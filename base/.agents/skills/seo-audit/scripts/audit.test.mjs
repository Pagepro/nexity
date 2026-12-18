import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { symlink } from "node:fs/promises";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";

import { audit, completeReview } from "./audit.mjs";
import { address } from "./http.mjs";
import { directives, observe, robots, sitemap } from "./observe.mjs";
import { grouped } from "./report.mjs";
import { documentsFrom } from "./sources.mjs";

const origin = "https://example.test";
const doc = (slug, metadata = {}) => ({
  _id: "id-" + slug,
  _type: "page",
  metadata: { slug: { current: slug }, ...metadata },
});
const markup = (path, links = "", head = "") => `<!doctype html><html lang="en"><head><title>Title ${path}</title>
<meta name=description content="Summary ${path}"><link rel="canonical" href="${path}">
<meta property="og:title" content="Social"><meta property="og:image" content="https://images.example.test/photo.jpg">
${head}</head><body><h1>Read about ${path}</h1><p>Useful information for visitors.</p>${links}</body></html>`;
const xml = (urls) => "<urlset>" + urls.map((url) => "<url><loc>" + url + "</loc></url>").join("") + "</urlset>";

async function folder(t) {
  const dir = await mkdtemp(join(tmpdir(), "audit-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

async function fixture(t, routes) {
  const out = await folder(t);
  const hits = [];
  const server = createServer((req, res) => {
    hits.push(req.url);
    const route = routes[req.url];
    if (typeof route === "function") return route(req, res);
    if (!route) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      req.url.endsWith(".xml") ? "application/xml" : req.url.endsWith(".txt") ? "text/plain" : "text/html",
    );
    res.end(route);
  });
  await new Promise((resolve, reject) => server.on("error", reject).listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const site = "http://127.0.0.1:" + server.address().port;
  const options = { out, site, local: true, delay: 0, profile: "public", environment: "production" };
  return { hits, site, options };
}

test("the CLI works through a skill directory symlink", async (t) => {
  const dir = await folder(t);
  const link = join(dir, "scripts");
  await symlink(import.meta.dirname, link, "junction");
  const help = execFileSync(process.execPath, [join(link, "audit.mjs"), "--help"], { encoding: "utf8" });
  assert.match(help, /--site=/);
});

test("robots combines repeated wildcard groups and respects specific groups, Allow and end anchors", () => {
  const policy = robots(
    "User-agent: *\nAllow: /\nUser-agent: *\nCrawl-delay: 10\nUser-agent: *\nDisallow: /admin\nDisallow: /privacy-policy\nAllow: /admin/help$\nDisallow: /*.pdf$",
  );
  assert.equal(policy.google(origin + "/admin").allow, false);
  assert.equal(policy.google(origin + "/admin/help").allow, true);
  assert.equal(policy.google(origin + "/admin/help/").allow, false);
  assert.equal(policy.crawler(origin + "/privacy-policy").allow, false);
  assert.equal(policy.google(origin + "/report.pdf").allow, false);
  const specific = robots(
    "User-agent: *\nDisallow: /\nUser-agent: Googlebot\nAllow: /\nUser-agent: Googlebot\nDisallow: /test",
  );
  assert.ok(specific.google(origin).allow);
  assert.ok(!specific.google(origin + "/test").allow);
  assert.ok(!specific.crawler(origin).allow);
});

test("empty allow and disallow lines separate agent groups without restricting paths", async (t) => {
  const text = "User-agent: *\nDisallow:  # no restrictions\n\nUser-agent: BadBot\nDisallow: /";
  const { options } = await fixture(t, { "/robots.txt": text, "/": markup("/") });
  const { run, pages } = await audit(options);
  assert.equal(run.coverage.html, 1);
  assert.equal(pages[0].google.allow, true);
  assert.ok(!run.findings.some((f) => f.rule === "crawl-root"));
  const specific = robots("User-agent: Googlebot\nAllow:\nUser-agent: *\nDisallow: /");
  assert.equal(specific.google(origin).allow, true);
  assert.equal(specific.crawler(origin).allow, false);
  const adjacent = robots("User-agent: *\nCrawl-delay: 10\nUser-agent: BadBot\nDisallow: /private");
  assert.equal(adjacent.google(origin + "/private").allow, false);
});

test("each X-Robots-Tag starts a new scope, including on an intentionally excluded page", async (t) => {
  const headers = ["otherbot: nofollow, noindex", "noindex"];
  const { site, options } = await fixture(t, {
    "/": (_, res) => {
      res.writeHead(200, { "Content-Type": "text/html", "X-Robots-Tag": headers });
      res.end(markup("/"));
    },
  });
  const single = { ...options, site: undefined, page: site + "/" };
  const { run, pages } = await audit(single);
  assert.equal(pages[0].noindex, true);
  assert.equal(pages[0].nofollow, false);
  assert.ok(run.findings.some((f) => f.rule === "noindex" && f.severity === "high"));
  const excluded = await audit({ ...options, exclude: ["/"] });
  assert.ok(!excluded.run.findings.some((f) => f.rule === "exclusion-lost"));
  headers.pop();
  const scoped = await audit(single);
  assert.equal(scoped.pages[0].noindex, false);
  assert.equal(scoped.pages[0].nofollow, false);
});

test("sitemap entries require XML and preserve query values", () => {
  assert.equal(sitemap("<html><loc>https://example.test</loc></html>"), null);
  assert.deepEqual(sitemap(xml(["/relative"])), { index: false, urls: [], rejected: 1 });
  assert.deepEqual(sitemap(xml([origin + "/?a=b&amp;q=2"])).urls, [origin + "/?a=b&q=2"]);
  assert.ok(
    sitemap("<sitemapindex><sitemap><loc><![CDATA[https://example.test/sub.xml]]></loc></sitemap></sitemapindex>")
      .index,
  );
  assert.equal(address("/?token=private", origin), null);
  assert.equal(address("https://user@example.test"), null);
  assert.equal(address("javascript:alert(1)", origin), null);
});

test("public query names survive sitemap and page audits without exposing credentials", async (t) => {
  const author = "/blog?author=jan";
  const routes = { "/": markup("/"), [author]: markup(author) };
  const { options, site, hits } = await fixture(t, routes);
  routes["/sitemap.xml"] = xml([site + "/", site + author]);
  const { run, pages } = await audit(options);
  assert.equal(run.maps.complete, true);
  assert.equal(run.maps.urls, 2);
  assert.ok(hits.includes(author));
  assert.ok(pages.every((p) => p.listed));
  const single = await audit({ ...options, site: undefined, page: site + author });
  assert.ok(single.pages[0].listed);
  assert.equal(address("/?author=jan&access_token=private", site), null);
  for (const key of [
    "token",
    "page_token",
    "access_token",
    "authToken",
    "api_key",
    "session_id",
    "client_secret",
    "X-Amz-Signature",
  ])
    assert.equal(address("/?" + key + "=private", site), null);
});

test("partial sitemap indexes retain confirmed entries and never report an unconfirmed absence", async (t) => {
  const routes = {
    "/": markup("/"),
    "/listed": markup("/listed").replace('href="/listed"', 'href="/"'),
    "/unknown": markup("/unknown"),
  };
  const { options, site, hits } = await fixture(t, routes);
  const secret = site + "/private?access_token=hidden-value";
  routes["/sitemap.xml"] = `<sitemapindex><sitemap><loc>${secret}</loc></sitemap>
    <sitemap><loc>${site}/pages.xml</loc></sitemap></sitemapindex>`;
  routes["/pages.xml"] = xml([site + "/", "/relative", secret, site + "/listed"]);
  const documents = join(options.out, "cms.json");
  await writeFile(documents, JSON.stringify([doc("listed", { noIndex: true }), doc("unknown")]));
  const { dir, run, pages } = await audit({ ...options, profile: "nexity", documents });
  assert.equal(run.maps.complete, false);
  assert.equal(run.maps.urls, 2);
  assert.equal(run.maps.rejected, 3);
  assert.deepEqual(
    run.maps.files.map((file) => file.rejected),
    [1, 2],
  );
  assert.ok(pages.find((p) => p.url === site + "/listed").listed);
  assert.ok(run.findings.some((f) => f.rule === "map-canonical" && f.url === site + "/listed"));
  assert.deepEqual(
    run.findings.filter((f) => f.rule === "map-membership").map((f) => f.url),
    [site + "/listed"],
  );
  assert.ok(!run.findings.some((f) => f.rule === "sitemap-file"));
  assert.ok(!hits.some((url) => url.includes("private")));
  const report = await readFile(join(dir, "report.html"), "utf8");
  assert.match(report, /3 sitemap entries skipped/);
  assert.doesNotMatch(report + JSON.stringify(run) + JSON.stringify(pages), /hidden-value/);
});

test("streamed tags, decorative images, raw JSON and social metadata remain distinct", () => {
  const record = observe(
    `<head><meta property="og:description" content="Social only"></head><body>
  <script>const text = '<title>fake</title>';</script><svg><title>fake</title></svg>
  <title>Search &amp; find</title><link rel="canonical" href="/"><meta name="robots" content="noindex">
  <h1 class="sr-only">A <em>real</em> heading</h1><img alt=""><img src="/x">
  <script type="application/ld+json">{"@graph":[{"@type":"WebSite","@id":"#site"}]}</script>
  <script type="application/ld+json">{bad}</script></body>`,
    { final: origin },
  );
  assert.equal(record.title, "Search & find");
  assert.equal(record.description, undefined);
  assert.equal(record.noindex, true);
  assert.equal(record.canonical, origin + "/");
  assert.equal(record.tags.find((t) => t.name === "title").place, "body");
  assert.equal(record.headings[0].srOnly, true);
  assert.equal(record.images.filter((i) => i.missing).length, 1);
  assert.deepEqual(record.schema.types, ["WebSite"]);
  assert.equal(record.schema.invalid, 1);
  assert.equal(directives("bingbot: noindex").noindex, false);
  assert.equal(directives("googlebot: none").nofollow, true);
});

test("published routes, listing IDs, fallback precedence and draft filtering", () => {
  const sources = documentsFrom(
    [
      { _type: "site", _id: "site", title: "Test", seo: { description: "Global" } },
      { ...doc("one", { seoTitle: "Specific", title: "Social" }), _type: "post", excerpt: "Teaser" },
      { ...doc("two"), _type: "case-study", excerpt: "Case" },
      { ...doc("episode"), _type: "podcast-episode", summary: "Show" },
      { _type: "blog-listing-page", _id: "blogListingPage" },
      doc("company/team"),
      { ...doc("private"), _id: "drafts.id" },
      { ...doc("later"), _id: "versions.1.id" },
    ],
    origin,
  );
  assert.equal(sources.size, 5);
  assert.equal(sources.get(origin + "/blog/one").title, "Specific | Test");
  assert.equal(sources.get(origin + "/blog/one").descriptionField, "excerpt");
  assert.equal(sources.get(origin + "/case-studies/two").description, "Case");
  assert.equal(sources.get(origin + "/podcast/episode").description, "Show");
  assert.equal(sources.get(origin + "/blog").description, "Global");
  assert.equal(sources.get(origin + "/company/team").descriptionField, "site.seo.description");
});

test("a missing sections field only implies an empty page on a full export", async (t) => {
  const out = await folder(t);
  const documents = join(out, "data.json");
  await writeFile(
    documents,
    JSON.stringify([
      doc("/", { description: "Home" }),
      { ...doc("news", { description: "News" }), sections: [{}] },
    ]),
  );
  const options = { site: origin, out, documents, offline: true };
  const partial = await audit(options);
  assert.deepEqual(partial.run.findings, []);
  const full = await audit({ ...options, "full-export": true });
  assert.deepEqual(
    full.run.findings.map((item) => item.rule),
    ["empty-sections"],
  );
  const repeat = await audit({ ...options, verify: join(full.dir, "findings.json") });
  assert.equal(repeat.run.changes[0].state, "unverified");
});

test("offline mode isolates one exclusion with its consequences and makes zero requests", async (t) => {
  const out = await folder(t);
  const documents = join(out, "data.ndjson");
  await writeFile(
    documents,
    [
      doc("/", { noIndex: true }),
      ...Array.from({ length: 19 }, (_, i) => ({ ...doc("article-" + i), _type: "post", excerpt: "An excerpt" })),
    ]
      .map((d) => JSON.stringify(d))
      .join("\n"),
  );
  const { run } = await audit({ site: origin, out, documents, offline: true });
  assert.equal(run.coverage.requests, 0);
  assert.deepEqual(
    run.findings.map((f) => f.rule),
    ["cms-exclusion"],
  );
  assert.equal(run.findings[0].document, "id-/");
});

test("home outside sitemap, nested sitemap, common footer, crawl depth and escaped report", async (t) => {
  const footer = '<footer><a href="/lost">&lt;script&gt;evil()&lt;/script&gt;</a></footer>';
  const routes = {
    "/": markup("/", '<a href="/a">A</a>', '<meta name="robots" content="noindex">'),
    "/a": markup("/a", '<a href="/b">B</a>' + footer),
    "/b": markup("/b", footer),
    "/unlinked": markup("/unlinked"),
    "/robots.txt": "User-agent: *\nDisallow: /private\nSitemap: /index.xml",
  };
  const { site, options, hits } = await fixture(t, routes);
  routes["/index.xml"] = `<sitemapindex><sitemap><loc>${site}/pages.xml</loc></sitemap></sitemapindex>`;
  routes["/pages.xml"] = xml(["/a", "/b", "/unlinked", "/private"].map((path) => site + path));
  const { run, pages, dir } = await audit(options);
  assert.equal(run.maps.urls, 4);
  assert.ok(run.findings.some((f) => f.rule === "noindex" && f.url === site + "/"));
  assert.equal(pages.find((p) => p.url === site + "/b").depth, 2);
  assert.ok(run.findings.some((f) => f.rule === "unreached" && f.url.endsWith("/unlinked")));
  assert.equal(grouped(run.findings).find((g) => g[0].rule === "broken-link").length, 2);
  assert.ok(!hits.includes("/private"));
  const output = await readFile(join(dir, "report.html"), "utf8");
  assert.ok(!output.includes("<script>evil()"));
  assert.ok(output.includes("&lt;script&gt;evil()"));
});

test("verification keeps the remaining duplicate titles and descriptions open after the first page changes", async (t) => {
  const paths = ["/a", "/b", "/c"];
  const routes = { "/": markup("/", paths.map((path) => `<a href="${path}">${path}</a>`).join("")) };
  for (const path of paths)
    routes[path] = markup(path)
      .replace("Title " + path, "Shared title")
      .replace("Summary " + path, "Shared summary");
  const { site, options } = await fixture(t, routes);
  const first = await audit(options);
  routes["/a"] = markup("/a");
  const next = await audit({ ...options, verify: join(first.dir, "findings.json") });
  for (const rule of ["duplicate-title", "duplicate-description"]) {
    const original = first.run.findings.filter((f) => f.rule === rule);
    const remaining = next.run.findings.filter((f) => f.rule === rule);
    assert.equal(original.length, 3);
    assert.deepEqual(
      remaining.map((f) => [f.url, f.state]),
      [
        [site + "/b", "persistent"],
        [site + "/c", "persistent"],
      ],
    );
    assert.deepEqual(
      remaining.map((f) => f.key),
      original.slice(1).map((f) => f.key),
    );
    assert.ok(remaining.every((f) => f.evidence === site + "/b · " + site + "/c"));
    assert.deepEqual(
      next.run.changes.filter((f) => f.rule === rule).map((f) => [f.url, f.state]),
      [[site + "/a", "fixed"]],
    );
  }
  assert.ok(!next.run.changes.some((f) => f.state === "unverified"));
  assert.match(await readFile(join(next.dir, "report.html"), "utf8"), /0 since last audit/);
});

test("verification keeps duplicate text groups separate and waits for a complete crawl to confirm a fix", async (t) => {
  const routes = { "/": markup("/") };
  const { site, options } = await fixture(t, routes);
  const paths = ["/a", "/b", "/c", "/d", "/e"];
  routes["/sitemap.xml"] = xml(paths.map((path) => site + path));
  for (const path of paths) {
    const text = (path < "/d" ? "First article. " : "Second article. ").repeat(20);
    routes[path] = markup(path).replace(/<body>.*<\/body>/s, `<body><h1>Article</h1><p>${text}</p></body>`);
  }
  const first = await audit(options);
  const verify = join(first.dir, "findings.json");
  routes["/a"] = routes["/a"].replaceAll("First article", "Revised article");
  const { run } = await audit({ ...options, verify });
  const remaining = run.findings.filter((f) => f.rule === "duplicate-digest");
  assert.deepEqual(
    grouped(remaining).map((group) => group.map((f) => f.url)),
    [
      [site + "/b", site + "/c"],
      [site + "/d", site + "/e"],
    ],
  );
  assert.ok(remaining.every((f) => f.state === "persistent"));
  assert.deepEqual(
    run.changes.filter((f) => f.rule === "duplicate-digest").map((f) => f.state),
    ["fixed"],
  );
  const partial = await audit({ ...options, verify, "max-pages": 2 });
  assert.equal(
    partial.run.changes.find((f) => f.rule === "duplicate-digest" && f.url === site + "/a").state,
    "unverified",
  );
});

test("verification tracks a replacement canonical by source and hreflang targets by language", async (t) => {
  const alt = (code, href) => `<link rel="alternate" hreflang="${code}" href="${href}">`;
  const home = (canonical, alternates) =>
    markup("/", "", alternates).replace('rel="canonical" href="/"', `rel="canonical" href="${canonical}"`);
  const routes = {
    "/": home("/missing", alt("fr", "/fr-old") + alt("de", "/de-old")),
    "/valid": markup("/valid"),
    "/de": markup("/de", "", alt("en", "/")),
    "/fr": markup("/fr", "", alt("en", "/")),
  };
  const { options, site } = await fixture(t, routes);
  const first = await audit(options);
  const relevant = (f) => f.url === site + "/" && ["canonical-target", "language-return"].includes(f.rule);
  assert.equal(first.run.findings.filter(relevant).length, 3);
  routes["/"] = home("/still-missing", alt("de", "/de") + alt("FR", "/fr-new"));
  const second = await audit({ ...options, verify: join(first.dir, "findings.json") });
  assert.deepEqual(
    second.run.findings.filter(relevant).map((f) => [f.target, f.state]),
    [
      [site + "/still-missing", "persistent"],
      [site + "/fr-new", "persistent"],
    ],
  );
  assert.deepEqual(
    second.run.changes.filter(relevant).map((f) => [f.target, f.state]),
    [[site + "/de-old", "fixed"]],
  );
  const verify = join(second.dir, "findings.json");
  routes["/"] = home("/valid", alt("fr", "/fr"));
  const third = await audit({ ...options, verify });
  assert.deepEqual(
    third.run.changes.filter(relevant).map((f) => f.state),
    ["fixed", "fixed"],
  );
  const partial = await audit({ ...options, verify, "max-pages": 1 });
  assert.deepEqual(
    partial.run.changes.filter(relevant).map((f) => f.state),
    ["unverified", "unverified"],
  );
});

test("verification accepts 2.8.1 keys and collapses stale copies from earlier comparisons", async (t) => {
  const routes = {
    "/": markup("/", '<a href="/b">B</a><a href="/c">C</a>'),
    "/b": markup("/b").replace("Title /b", "Shared"),
    "/c": markup("/c").replace("Title /c", "Shared"),
  };
  const { site, options } = await fixture(t, routes);
  const prior = (rule, path, target, evidence) => ({
    rule,
    url: site + path,
    target: site + target,
    evidence,
    key: JSON.stringify([rule, site + path, site + target]),
  });
  const verify = join(options.out, "legacy.json");
  await writeFile(
    verify,
    JSON.stringify({
      format: 1,
      target: site + "/",
      environment: "production",
      pageOnly: false,
      offline: false,
      nexity: false,
      findings: [
        prior("duplicate-title", "/b", "/b"),
        prior("canonical-target", "/", "/old"),
        prior("language-return", "/", "/fr-old", "fr · 404 " + site + "/fr-old"),
      ],
      changes: [{ ...prior("duplicate-title", "/b", "/a"), state: "unverified" }],
    }),
  );
  routes["/"] = routes["/"].replace("</head>", '<link rel="alternate" hreflang="fr" href="/fr-new"></head>');
  const { run } = await audit({ ...options, verify });
  assert.equal(run.findings.find((f) => f.rule === "language-return").state, "persistent");
  assert.deepEqual(
    run.findings.filter((f) => f.rule === "duplicate-title").map((f) => f.state),
    ["persistent", "new"],
  );
  assert.deepEqual(
    run.changes.map((f) => [f.rule, f.state]),
    [["canonical-target", "fixed"]],
  );
});

test("header-only exclusion and redirect chains, including blocked hops", async (t) => {
  const redirect = (to) => (_, res) => {
    res.writeHead(301, { location: to });
    res.end();
  };
  const routes = {
    "/": markup("/to-loop", '<a href="/jump">jump</a><a href="/header">read</a><a href="/other">other</a>'),
    "/robots.txt": "User-agent: *\nDisallow: /blocked",
    "/sitemap.xml": "<html>not XML</html>",
    "/header": (_, res) => {
      res.writeHead(200, { "content-type": "text/html", "X-Robots-Tag": "noindex" });
      res.end(markup("/header"));
    },
    "/to-loop": redirect("/loop"),
    "/loop": redirect("/to-loop"),
    "/jump": redirect("/blocked"),
    "/other": redirect("https://example.test/external"),
  };
  const { options, hits } = await fixture(t, routes);
  const { run, pages } = await audit({ ...options, key: ["/header"] });
  assert.ok(run.findings.some((f) => f.rule === "noindex" && f.evidence.includes("X-Robots-Tag")));
  assert.ok(run.findings.some((f) => f.rule === "sitemap-file"));
  assert.ok(run.findings.some((f) => f.rule === "canonical-target" && f.evidence.includes("redirect loop")));
  assert.ok(!hits.includes("/blocked"));
  assert.equal(pages.find((p) => p.url.endsWith("/other")).error, "outside scope");
});

test("page mode, DOM comparison, verification after a timeout and actual repair", async (t) => {
  const routes = { "/": markup("/", '<a href="/next">Next</a>').replace(/<title>.*?<\/title>/, "") };
  const { options, site, hits } = await fixture(t, routes);
  const rendered = join(options.out, "rendered.json");
  await writeFile(rendered, JSON.stringify({ [site + "/"]: markup("/") }));
  const single = { ...options, site: undefined, page: site + "/" };
  const dom = await audit({ ...single, rendered });
  assert.ok(dom.run.findings.some((f) => f.rule === "dom"));
  assert.equal(hits.includes("/next"), false);
  const first = await audit(single);
  const verify = join(first.dir, "findings.json");
  assert.ok(first.run.findings.some((f) => f.rule === "title"));
  routes["/"] = () => {};
  const lost = await audit({ ...single, verify, timeout: 100 });
  assert.equal(lost.run.changes.find((f) => f.rule === "title").state, "unverified");
  routes["/"] = markup("/");
  const fixed = await audit({ ...single, verify: join(lost.dir, "findings.json") });
  assert.equal(fixed.run.changes.find((f) => f.rule === "title").state, "fixed");
  await assert.rejects(audit({ ...options, verify }), /same target/);
});

test("protected preview is not a production error, sample is bounded and query overlap is a review", async (t) => {
  const preview = await fixture(t, { "/robots.txt": "User-agent: *\nDisallow: /" });
  const routes = { "/": markup("/", '<a href="/more">More</a>'), "/more": markup("/more") };
  const { site, options } = await fixture(t, routes);
  const search = join(options.out, "search.json");
  await writeFile(
    search,
    JSON.stringify({
      rows: ["/", "/more"].map((path) => ({ keys: [site + path, "shared query"], impressions: 12 })),
    }),
  );
  const { run } = await audit({ ...options, preview: preview.site, search });
  assert.ok(!run.findings.some((f) => f.rule === "preview-index"));
  assert.equal(run.findings.filter((f) => f.rule === "query-overlap").length, 2);
  assert.deepEqual(preview.hits, ["/robots.txt"]);
  assert.equal((await audit({ ...options, "max-pages": 1 })).run.coverage.skipped, 1);
});

test("Nexity distinguishes a valid Markdown response from an indexable alternate and verifies a social image", async (t) => {
  const routes = {};
  const { site, options } = await fixture(t, routes);
  routes["/sitemap.xml"] = xml([site + "/"]);
  routes["/llms.txt"] = "- [Home](" + site + "/index.md)";
  routes["/social"] = (_, res) => {
    res.writeHead(200, { "content-type": "image/png" });
    res.end("png");
  };
  const page = markup(
    "/",
    "",
    `<meta name="viewport" content="width=device-width">
    <link rel="alternate" type="text/markdown" href="/index.md">
    <script type="application/ld+json">{"@graph":[{"@type":"WebPage","@id":"#webpage"}]}</script>`,
  ).replace("https://images.example.test/photo.jpg", "/social");
  function markdown(req, res) {
    res.writeHead(200, {
      "content-type": "text/markdown",
      "X-Robots-Tag": ["otherbot: nofollow", "noindex"],
      Vary: "Accept",
      Link: `<${site}/>; rel="canonical"`,
    });
    res.end("# Home");
  }
  routes["/index.md"] = markdown;
  routes["/"] = (req, res) => {
    if (req.headers.accept === "text/markdown") return markdown(req, res);
    res.writeHead(200, { "content-type": "text/html" });
    res.end(page);
  };
  const good = await audit({ ...options, profile: "nexity" });
  assert.deepEqual(good.run.findings, []);
  routes["/index.md"] = page;
  routes["/social"] = page;
  const bad = await audit({ ...options, profile: "nexity" });
  assert.deepEqual(bad.run.findings.map((f) => f.rule).sort(), ["markdown", "social-image"]);
});

test("page-only redirect checks the final page. A changed deployment cannot close an unrelated issue", async (t) => {
  const routes = {
    "/old": (_, res) => {
      res.writeHead(308, { location: "/target" });
      res.end();
    },
    "/target": markup("/target").replace(/<title>.*?<\/title>/, ""),
  };
  const { site, options } = await fixture(t, routes);
  const single = { ...options, site: undefined, page: site + "/old" };
  const run = await audit(single);
  assert.ok(run.run.findings.some((f) => f.rule === "title" && f.url.endsWith("/target")));
  assert.equal(run.run.coverage.skipped, 0);
  await assert.rejects(
    audit({ ...single, environment: "unknown", verify: join(run.dir, "findings.json") }),
    /same target/,
  );
});

test("a declared Sanity exclusion explains missing JSON-LD and sitemap entries", async (t) => {
  const routes = {
    "/": markup("/", "", '<meta name="robots" content="noindex">'),
    "/llms.txt": "- [Listed](/listed.md)",
  };
  const { options, site } = await fixture(t, routes);
  routes["/sitemap.xml"] = xml([site + "/listed"]);
  routes["/listed"] = markup("/listed", "", '<script type="application/ld+json">bad</script>');
  const documents = join(options.out, "cms.json");
  await writeFile(documents, JSON.stringify({ result: [doc("/", { noIndex: true }), doc("listed")] }));
  const { run } = await audit({ ...options, profile: "nexity", documents });
  const home = run.findings.filter((f) => f.url === site + "/");
  assert.deepEqual(
    home.map((f) => f.rule),
    ["noindex"],
  );
  assert.equal(home[0].owner, "Sanity");
  assert.ok(run.findings.some((f) => f.rule === "schema-json"));
  assert.equal(run.model.expectedInSitemap, 1);
});

test("completes a page review offline, escapes untrusted copy and rechecks fresh evidence", async (t) => {
  const { hits, site, options } = await fixture(t, { "/price": markup("/price") });
  const page = { ...options, site: undefined, page: site + "/price" };
  const { dir, run } = await audit({ ...page, query: "pricing plans", "link-limit": "2" });
  const read = (file) => readFile(join(dir, file), "utf8");
  const input = JSON.parse(await read("review-input.json"));
  const file = join(dir, "review.json");
  const raw = "</script><script>attack()</script>";
  const review = {
    url: input.url,
    fingerprint: input.fingerprint,
    intent: {
      query: input.query,
      source: "user",
      task: "Compare plans",
      fit: "partial",
      quote: input.title,
      reason: "The page omits amounts.",
    },
    quality: {
      assessment: "Missing prices.",
      strengths: [],
      gaps: [{ quote: "Useful information for visitors.", reason: "A visitor needs prices." }],
    },
    fixes: [
      {
        target: "title",
        action: "Name the plans",
        before: input.title,
        after: raw,
        priority: "first",
        confidence: "hypothesis",
        problem: "A generic title gives no context.",
        impact: "Readers can identify the pricing page.",
        verify: "Read the updated title.",
      },
    ],
  };
  await writeFile(file, JSON.stringify(review));
  const requests = hits.slice();
  const result = execFileSync(
    process.execPath,
    [join(import.meta.dirname, "audit.mjs"), "--complete=" + dir, "--review=" + file],
    { encoding: "utf8" },
  );
  assert.equal(JSON.parse(result).proposedEdits, 1);
  assert.deepEqual(hits, requests);
  const html = await read("report.html");
  assert.ok(html.includes('href="#edit-1"') && html.includes('id="intent"') && html.includes('id="quality"'));
  assert.ok(!html.includes(raw) && html.includes("&lt;script&gt;attack()&lt;/script&gt;"));
  const saved = JSON.parse(await read("findings.json"));
  assert.deepEqual(saved.findings, JSON.parse(JSON.stringify(run.findings)));
  assert.equal(saved.editorial.fixes[0].after, raw);
  const completion = { complete: dir, review: file };
  await writeFile(file, JSON.stringify({ ...review, url: site + "/different" }));
  await assert.rejects(completeReview(completion), /URL or fingerprint/);
  const next = await audit({ ...page, verify: join(dir, "findings.json") });
  assert.equal(next.run.linkLimit, 2);
  assert.equal(next.run.review.query, input.query);
  assert.equal(next.run.editorial, undefined);
  const record = JSON.parse(await read("evidence.ndjson"));
  record.content += " This has changed.";
  await writeFile(join(dir, "evidence.ndjson"), JSON.stringify(record));
  await assert.rejects(completeReview(completion), /evidence changed/);
  assert.ok((await read("report.html")) === html);
});

test("rejects incompatible review and link options before fetching", async () => {
  await assert.rejects(audit({ site: origin, query: "plans" }), /live --page/);
  await assert.rejects(
    audit({ page: origin, documents: "export.json", offline: true, "link-limit": "0" }),
    /live --page/,
  );
  await assert.rejects(audit({ page: origin, query: "  " }), /target query/);
  await assert.rejects(audit({ page: origin, "link-limit": "31" }), /between 0 and 30/);
  await assert.rejects(completeReview({ complete: ".", review: "review.json", page: origin }), /no crawl options/);
});
