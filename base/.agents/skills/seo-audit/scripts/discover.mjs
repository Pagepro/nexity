import { address, client } from "./http.mjs";
import { probeDestinations } from "./link-checks.mjs";
import { canonicalHeaders, directives, observe, robots, sitemap } from "./observe.mjs";

const html = (type) => type === "text/html" || type === "application/xhtml+xml";
const failed = (item) => item.error || (item.status !== 200 ? "HTTP " + item.status : null);
const brief = ({ body, link, robots, ...fields }) => ({ ...fields, robots: robots?.join(" · ") });

function candidate(url, origin) {
  if (!url || new URL(url).origin !== origin) return false;
  const { pathname, searchParams } = new URL(url);
  if (/^\/(?:admin|api|_next|wp-admin|logout|signout|cart|checkout)(?:\/|$)/i.test(pathname)) return false;
  if (/\.(?:md|pdf|zip|xml|json|txt|svg|png|jpe?g|gif|webp|avif|mp[34]|mov|css|js|woff2?)$/i.test(pathname))
    return false;
  return [...searchParams.keys()].every((key) => /^(?:p|page|lang|locale|category|author)$/i.test(key));
}

async function setup(origin, network) {
  const robotsFile = await network.visit(origin + "/robots.txt", undefined, "text/plain");
  const missing = [404, 410].includes(robotsFile.status);
  const error = missing
    ? null
    : failed(robotsFile) ||
      (html(robotsFile.type) && /<html|<!doctype\s+html/i.test(robotsFile.body)
        ? "HTML instead of robots.txt"
        : null);
  const policy = robots(!error && !missing ? robotsFile.body : "");
  const permits = (url) => !error && policy.crawler(url).allow;
  const info = {
    ...brief(robotsFile),
    error,
    missing,
    root: policy.google(origin + "/"),
    maps: policy.maps.map((url) => address(url, origin)).filter(Boolean),
  };
  return { network, policy, permits, info };
}

async function mapsFor(context, origin) {
  const queue = [...new Set(context.info.maps.length ? context.info.maps : [origin + "/sitemap.xml"])];
  const visited = new Set(),
    urls = new Set(),
    files = [];
  let outside = 0;
  while (queue.length && visited.size < 20) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    const res = await context.network.visit(url, context.permits, "application/xml, text/xml");
    const parsed = !failed(res) && sitemap(res.body);
    const error = failed(res) || (!parsed ? "Invalid or unsupported sitemap XML" : null);
    files.push({ ...brief(res), error, entries: parsed?.urls?.length ?? 0, rejected: parsed?.rejected ?? 0 });
    if (!parsed) continue;
    for (const entry of parsed.urls) {
      if (parsed.index) queue.push(entry);
      else if (new URL(entry).origin === origin) urls.add(entry);
      else outside++;
    }
  }
  const rejected = files.reduce((total, file) => total + file.rejected, 0);
  return {
    files,
    urls,
    outside,
    rejected,
    truncated: queue.length > 0,
    complete: !queue.length && !outside && !rejected && files.every((file) => !file.error),
  };
}

async function readPage(context, url, rendered, singlePage) {
  const res = await context.network.visit(url, context.permits);
  const page = { ...brief(res), google: context.policy.google(res.final || url) };
  if (res.status === 200 && html(res.type)) {
    const raw = observe(res.body, res, singlePage);
    const markup = rendered?.[res.final];
    if (typeof markup === "string" && markup.trim()) {
      const dom = observe(markup, res, singlePage);
      Object.assign(page, dom, {
        observed: true,
        rendered: true,
        domNoindex: dom.noindex,
        http: {
          ...(singlePage && { content: raw.content }),
          tags: raw.tags,
          headings: raw.headings,
          noindex: raw.noindex,
          canonical: raw.canonical,
          title: raw.title,
        },
        noindex: raw.noindex || dom.noindex,
        ...(singlePage && { nofollow: raw.nofollow || dom.nofollow }),
      });
    } else Object.assign(page, raw, { observed: true });
  }
  return page;
}

async function extras(context, pages, config) {
  const { origin, nexity, sample } = config;
  const images = new Map();
  let markdownCount = 0;
  let llms;
  if (nexity && !config.pageOnly) {
    const result = await context.network.visit(origin + "/llms.txt", context.permits, "text/plain");
    const entries = [...(result.body || "").matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => address(m[1], origin))
      .filter(Boolean);
    llms = {
      ...brief(result),
      entries,
      error: failed(result) || (html(result.type) ? "HTML instead of llms.txt" : null),
    };
  }
  const sampled = new Set();
  for (const page of pages) {
    if (!page.observed || page.url !== page.final) continue;
    const image = page.tags.find((t) => t.name === "og:image")?.value;
    if (image && new URL(image).origin === origin && (images.size < sample || images.has(image))) {
      if (!images.has(image))
        images.set(image, brief(await context.network.visit(image, context.permits, "image/*")));
      page.image = images.get(image);
    }
    const route = page.doc?.type ?? new URL(page.url).pathname.split("/")[1];
    if (
      !nexity ||
      page.noindex ||
      page.excluded ||
      sampled.has(route) ||
      markdownCount >= sample ||
      (page.canonical && page.canonical !== page.url)
    )
      continue;
    sampled.add(route);
    markdownCount++;
    const path = new URL(page.url).pathname;
    const twin = origin + (path === "/" ? "/index" : path.replace(/\/$/, "")) + ".md";
    page.markdown = [];
    for (const url of [twin, page.url]) {
      const result = await context.network.visit(url, context.permits, url === twin ? "*/*" : "text/markdown");
      page.markdown.push({
        ...brief(result),
        canonical: canonicalHeaders(result.link, result.final)[0],
        noindex: directives(result.robots).noindex,
      });
    }
  }
  return llms;
}

export async function discover(config) {
  const { target, origin, pageOnly, docs, search, key, exclude, maxPages, offline, preview } = config;
  const queue = new Map(),
    pages = [];
  const add = (url, source) => {
    if (!url || new URL(url).origin !== origin || (pageOnly && url !== target)) return;
    if (!queue.has(url)) queue.set(url, new Set());
    queue.get(url).add(source);
  };
  add(target, "requested");
  for (const url of key) add(url, "important");
  for (const url of exclude) add(url, "excluded");
  for (const item of config.previous?.findings ?? []) add(address(item.url), "verify");
  for (const url of docs.keys()) add(url, "cms");
  const network = client(origin, config);
  const context = offline ? null : await setup(origin, network);
  const maps = context && !context.info.error ? await mapsFor(context, origin) : null;
  for (const url of maps?.urls || []) add(url, "sitemap");
  if (!offline) for (const url of search.keys()) if (candidate(url, origin)) add(url, "search");
  const blocked = new Set();
  for (const [url, sources] of queue) {
    if (pages.length >= maxPages || context?.info.error) break;
    if (!offline && !candidate(url, origin) && !sources.has("requested") && !sources.has("important")) {
      blocked.add(url);
      continue;
    }
    if (offline && !docs.has(url)) {
      blocked.add(url);
      continue;
    }
    const page = offline ? { url, final: url } : await readPage(context, url, config.rendered, pageOnly);
    if (pageOnly && page.observed && page.final !== url) {
      page.requested = url;
      page.url = page.final;
    }
    page.doc = docs.get(page.url);
    page.search = search.get(page.url);
    page.important = url === origin + "/" || key.includes(url) || pageOnly;
    page.excluded = exclude.includes(page.url);
    page.listed = maps?.urls.has(page.url);
    pages.push(page);
    if (!page.observed || pageOnly) continue;
    if (page.final !== url) add(page.final, "redirect");
    add(page.canonical, "canonical");
    for (const alt of page.languages) add(alt.url, "language");
    for (const link of page.links) {
      if (candidate(link.url, origin)) add(link.url, "link");
    }
  }
  for (const page of pages) page.sources = [...queue.get(page.requested || page.url)];
  const llms = context && !context.info.error ? await extras(context, pages, config) : null;
  if (pageOnly && pages[0]?.observed) await probeDestinations(context, pages[0], config);
  let previewInfo;
  if (preview) {
    const remote = client(preview, config);
    const check = await setup(preview, remote);
    previewInfo = { origin: preview, robots: check.info };
    if (!check.info.error) {
      const targets = pages
        .filter((p) => p.important || p.observed)
        .sort((a, b) => Number(b.important) - Number(a.important))
        .slice(0, config.sample);
      for (const page of targets) {
        const res = await readPage(
          check,
          preview + (page.requested || page.url).slice(origin.length),
          undefined,
          false,
        );
        const { url, status, final, error, google, observed, noindex, canonical, title, robots: header } = res;
        page.preview = { url, status, final, error, google, observed, noindex, canonical, title, header };
      }
    }
    previewInfo.requests = remote.count();
  }
  const seen = new Set(pages.map((page) => page.requested || page.url));
  const pending = [...queue.keys()].filter((url) => !seen.has(url));
  const skipped = pending.map((url) => ({
    url,
    reason: blocked.has(url)
      ? offline
        ? "no matching document"
        : "path policy"
      : context?.info.error || "page limit",
  }));
  return {
    pages,
    skipped,
    preview: previewInfo,
    robots: context?.info,
    llms,
    maps: maps && { ...maps, urls: maps.urls.size },
    coverage: {
      discovered: queue.size,
      examined: pages.length,
      html: pages.filter((p) => p.observed).length,
      unavailable: pages.filter((p) => !offline && !p.observed).length,
      skipped: skipped.length,
      requests: network.count() + (previewInfo?.requests || 0),
    },
  };
}
