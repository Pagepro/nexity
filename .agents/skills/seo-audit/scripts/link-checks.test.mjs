import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";

import { discover } from "./discover.mjs";
import { checkDestinations } from "./link-checks.mjs";
import { evaluate } from "./rules.mjs";

const links = (...paths) => paths.map((path) => '<a href="' + path + '">' + path + "</a>").join("");
const markup = (body) => "<body><main>" + body + "</main></body>";
const redirect = (location) => [302, { location }];

async function fixture(t, routes) {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request.url);
    const route = routes[request.url] ?? [404];
    if (typeof route === "string") {
      response.writeHead(200, { "content-type": "text/html" });
      response.end(route);
    } else {
      response.writeHead(route[0], route[1]);
      response.end();
    }
  });
  await new Promise((resolve, reject) => server.on("error", reject).listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const origin = "http://127.0.0.1:" + server.address().port;
  const scan = (options = {}) =>
    discover({
      origin,
      target: origin + "/",
      pageOnly: true,
      linkLimit: 10,
      maxPages: 20,
      sample: 0,
      docs: new Map(),
      search: new Map(),
      exclude: [],
      key: [],
      delay: 0,
      local: true,
      ...options,
    });
  return { origin, requests, scan };
}

function outcomes(page) {
  const checks = [];
  checkDestinations(
    (rule, broken, severity, label, evidence, owner, fix, verify, target) =>
      checks.push({ rule, broken, evidence, target }),
    page,
  );
  return checks;
}

test("single page samples distinct body links first, never expands them or stores their HTML", async (t) => {
  const { origin, requests, scan } = await fixture(t, {
    "/":
      "<body><nav>" +
      links("/other", "/gone") +
      "</nav><main>" +
      links("/gone#section", "/gone", "/article.html", "/late") +
      "</main></body>",
    "/gone": [410],
    "/article.html": markup(links("/deeper") + "body of destination"),
  });
  const result = await scan({ linkLimit: 2 });
  const [page] = result.pages;
  assert.equal(result.coverage.html, 1);
  assert.equal(result.coverage.requests, 5);
  assert.equal(page.linkCandidates, 4);
  assert.deepEqual(requests, ["/robots.txt", "/sitemap.xml", "/", "/gone", "/article.html"]);
  assert.ok(!JSON.stringify(page).includes("body of destination"));
  const [broken, healthy] = outcomes(page);
  assert.equal(broken.rule, "broken-link");
  assert.equal(broken.broken, true);
  assert.equal(broken.target, origin + "/gone");
  assert.match(broken.evidence, /body .*410/);
  assert.equal(healthy.broken, false);
  assert.equal(healthy.target, origin + "/article.html");
});

test("unsafe paths, robots rules, exclusions, downloads and query strings stay outside the sample", async (t) => {
  const { origin, requests, scan } = await fixture(t, {
    "/robots.txt": "User-agent: *\nDisallow: /denied",
    "/": markup(
      links(
        "/",
        "/#top",
        "#here",
        "/admin",
        "/api/post",
        "/en/logout",
        "/cart/add",
        "/confirm/action",
        "/safe/%6Cogout",
        "/safe%2Fdelete",
        "/nested/%FF",
        "/print.pdf",
        "/file.zip",
        "/post?action=delete",
        "/?page=1",
        "/excluded/",
        "/denied",
        "https://other.invalid/",
        "/article",
      ) +
        '<a href="/nonpage" download>File</a><a href="/skip" rel="noopener nofollow">Unfollowed</a>' +
        '<form><a href="/action">Submit</a></form>',
    ),
  });
  const [page] = (await scan({ exclude: [origin + "/excluded"] })).pages;
  assert.equal(page.linkCandidates, 1);
  assert.deepEqual(requests, ["/robots.txt", "/sitemap.xml", "/", "/article"]);
  assert.equal(outcomes(page)[0].broken, true);
});

test("redirects recheck policy, preserve the original target and leave ambiguous outcomes unverified", async (t) => {
  const { origin, requests, scan } = await fixture(t, {
    "/robots.txt": "User-agent: *\nDisallow: /denied",
    "/": markup(
      links("/old", "/outside", "/unsafe", "/robot", "/hidden", "/loop", "/asset", "/unavailable", "/private"),
    ),
    "/old": redirect("/missing"),
    "/outside": redirect("https://other.invalid/"),
    "/unsafe": redirect("/logout"),
    "/robot": redirect("/denied"),
    "/hidden": redirect("/excluded"),
    "/loop": redirect("/loop"),
    "/asset": [200, { "content-type": "application/octet-stream" }],
    "/unavailable": [503],
    "/private": [403],
  });
  const [page] = (await scan({ exclude: [origin + "/excluded"] })).pages;
  const checks = outcomes(page);
  assert.equal(checks.length, 1);
  assert.equal(checks[0].target, origin + "/old");
  assert.match(checks[0].evidence, /302 .*old.*404 .*missing/);
  assert.deepEqual(
    page.linkChecks.map((link) => link.error),
    [
      undefined,
      "outside scope",
      "path policy",
      "robots.txt",
      "path policy",
      "redirect loop",
      "non-HTML response",
      "HTTP 503",
      "HTTP 403",
    ],
  );
  assert.ok(!requests.some((url) => ["/logout", "/denied", "/excluded"].includes(url)));
});

test("zero budget, nofollow in initial HTML and explicit page exclusions prevent destination requests", async (t) => {
  const routes = { "/": markup(links("/one")) };
  const { origin, requests, scan } = await fixture(t, routes);
  const [disabled] = (await scan({ linkLimit: 0 })).pages;
  assert.equal(disabled.linkCandidates, 1);
  assert.deepEqual(disabled.linkChecks, []);
  const [excluded] = (await scan({ exclude: [origin + "/"] })).pages;
  assert.deepEqual(excluded.linkChecks, []);
  routes["/"] = '<meta name="robots" content="nofollow">' + markup("Initial text");
  const [rendered] = (await scan({ rendered: { [origin + "/"]: markup(links("/two")) } })).pages;
  assert.equal(rendered.http.content, "Initial text");
  assert.equal(rendered.content, "/two");
  assert.deepEqual(rendered.linkChecks, []);
  assert.ok(!requests.some((url) => ["/one", "/two"].includes(url)));
});

test("redirect budget and rate limit stop further requests without certifying a repair", async (t) => {
  const routes = { "/": markup(links("/step-1", "/via")), "/via": redirect("/later"), "/busy": [429] };
  for (let step = 1; step <= 7; step++) routes["/step-" + step] = redirect("/step-" + (step + 1));
  const { requests, scan } = await fixture(t, routes);
  const [page] = (await scan()).pages;
  assert.equal(page.linkChecks.length, 2);
  assert.ok(page.linkChecks.every((link) => link.error === "link request limit"));
  assert.equal(requests.filter((url) => url.startsWith("/step-")).length, 5);
  assert.deepEqual(outcomes(page), []);
  routes["/"] = markup(links("/busy", "/later"));
  const [busy] = (await scan()).pages;
  assert.equal(busy.linkChecks[0].status, 429);
  assert.deepEqual(outcomes(busy), []);
  assert.ok(!requests.includes("/later"));
});

test("site and offline discovery keep their existing scope", async (t) => {
  const { origin, requests, scan } = await fixture(t, { "/": markup(links("/next")), "/next": markup("End") });
  const site = await scan({ pageOnly: false });
  assert.equal(site.coverage.html, 2);
  assert.equal(requests.filter((url) => url === "/next").length, 1);
  assert.ok(site.pages.every((page) => !page.linkChecks && !page.content));
  const offline = await scan({ offline: true, docs: new Map([[origin + "/", {}]]) });
  assert.equal(offline.coverage.requests, 0);
  assert.equal(offline.pages[0].linkChecks, undefined);
});

test("a repeat audit only closes a still-linked 404 after confirming an HTML response", async (t) => {
  const routes = { "/": markup("Compare the plans " + links("/plans")) };
  const { origin, scan } = await fixture(t, routes);
  const config = { pageOnly: true, origin };
  const previous = evaluate(await scan(), config);
  assert.ok(previous.findings.some((finding) => finding.rule === "broken-link"));
  const state = async (options) => {
    const result = evaluate(await scan(options), { ...config, previous });
    return result.changes.find((item) => item.rule === "broken-link").state;
  };
  routes["/plans"] = [503];
  assert.equal(await state(), "unverified");
  routes["/plans"] = markup("Pick a plan");
  assert.equal(await state({ linkLimit: 0 }), "unverified");
  assert.equal(await state(), "fixed");
});
