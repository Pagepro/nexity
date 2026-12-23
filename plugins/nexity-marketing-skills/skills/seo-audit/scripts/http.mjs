import { lookup } from "node:dns";
import { get as http } from "node:http";
import { get as https } from "node:https";
import { BlockList, isIP } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

export function address(value, base) {
  if (typeof value !== "string" || !value.trim() || value.length > 3000) return null;
  try {
    const url = new URL(value.trim(), base);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    url.hash = "";
    for (const key of url.searchParams.keys()) {
      if (key.toLowerCase() === "author") continue;
      if (/token|secret|password|signature|session|auth|api.?key|^key$|^code$|^email$|^preview$/i.test(key))
        return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

const restricted = new BlockList();
for (const range of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.168.0.0/16",
  "192.0.0.0/24",
  "198.18.0.0/15",
  "224.0.0.0/3",
]) {
  const [ip, bits] = range.split("/");
  restricted.addSubnet(ip, Number(bits));
}
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");

function allowedIp(ip, local) {
  if (local) return ip === "127.0.0.1" || ip === "::1";
  return isIP(ip) === 4 ? !restricted.check(ip) : publicV6.check(ip, "ipv6");
}

function read(url, accept, local, timeout) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const hostname = target.hostname.replace(/^\[|\]$/g, "");
    if (isIP(hostname) && !allowedIp(hostname, local)) return reject(new Error("network scope"));
    const get = target.protocol === "https:" ? https : http;
    const request = get(
      target,
      {
        signal: AbortSignal.timeout(timeout),
        agent: false,
        headers: { accept, "user-agent": "NexityAudit/1.0", "accept-encoding": "identity" },
        // Validate the addresses returned to the socket, including after each redirect.
        lookup(name, options, done) {
          lookup(name, { ...options, all: true }, (error, records) => {
            if (error) return done(error);
            const safe = records.filter((record) => allowedIp(record.address, local));
            if (!safe.length) return done(new Error("network scope"));
            if (options.all) return done(null, safe);
            done(null, safe[0].address, safe[0].family);
          });
        },
      },
      (response) => {
        const headers = response.headers;
        const item = {
          status: response.statusCode,
          type: (headers["content-type"] || "").split(";")[0].toLowerCase().trim(),
          robots: response.headersDistinct["x-robots-tag"] ?? [],
          link: headers.link || "",
          vary: headers.vary || "",
          location: headers.location,
        };
        if (item.status >= 300 || item.type.startsWith("image/")) {
          resolve({ ...item, body: "" });
          response.destroy();
          return;
        }
        const chunks = [];
        let size = 0;
        response.on("error", reject);
        response.on("data", (chunk) => {
          size += chunk.length;
          if (size > 4_000_000) response.destroy(new Error("size limit"));
          else chunks.push(chunk);
        });
        response.on("end", () => resolve({ ...item, body: Buffer.concat(chunks).toString("utf8") }));
      },
    );
    request.on("error", reject);
  });
}

export function client(origin, { local = false, delay = 200, timeout = 10000, maxRequests = 500 }) {
  if (local && !["127.0.0.1", "[::1]", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("--local needs an explicit loopback URL");
  }
  let requests = 0;
  let next = 0;
  let paused = false;
  return {
    count: () => requests,
    async visit(url, permits = () => true, accept = "text/html, application/xhtml+xml") {
      const trail = [];
      let final = address(url);
      const stop = (error) => ({ url, final, trail, error });
      while (true) {
        if (!final || new URL(final).origin !== origin) return stop("outside scope");
        if (!permits(final)) return stop("robots.txt");
        if (trail.some((hop) => hop.url === final)) return stop("redirect loop");
        if (trail.length >= 9) return stop("redirect limit");
        if (requests >= maxRequests || paused) return stop(paused ? "rate limited" : "request limit");
        if (next > Date.now()) await sleep(next - Date.now());
        requests++;
        next = Date.now() + delay;
        let result;
        try {
          result = await read(final, accept, local, timeout);
        } catch (error) {
          return stop(error.name === "AbortError" ? "timeout" : error.code || error.message);
        }
        const { location, ...response } = result;
        if (result.status === 429) paused = true;
        if (![301, 302, 303, 307, 308].includes(result.status) || !location) {
          return { url, final, trail, ...response };
        }
        trail.push({ url: final, status: result.status });
        final = address(location, final);
      }
    },
  };
}
