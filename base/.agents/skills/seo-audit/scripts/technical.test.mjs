import assert from "node:assert/strict";
import { test } from "node:test";

import { observe, sitemap } from "./observe.mjs";
import { pageSignals } from "./onpage.mjs";
import { evaluate } from "./rules.mjs";

const origin = "https://example.test";
const url = origin + "/story";
const og = `<meta property="og:url" content="${url}"><meta property="og:type" content="article">
  <meta property="og:title" content="The article"><meta property="og:description" content="Shared summary">
  <meta property="og:image" content="/cover.jpg">`;

function page(body, head = "", singlePage = true) {
  const html = `<html lang="en"><head><link rel="canonical" href="${url}">
    <meta name="viewport" content="width=device-width">${head}</head><body>${body}</body></html>`;
  return {
    url,
    final: url,
    status: 200,
    trail: [],
    important: true,
    observed: true,
    ...observe(html, { final: url }, singlePage),
  };
}

function check(p, options = {}) {
  const result = evaluate({ pages: [p], coverage: { skipped: 0 } }, { origin, pageOnly: true, ...options });
  return { ...result, rules: result.findings.map((f) => f.rule) };
}

test("sitemap accepts stylesheet processing instructions without using the stylesheet URL", () => {
  const prefix = `<?xml version="1.0" encoding="UTF-8"?><?xml-stylesheet type="text/xsl" href="//elsewhere.test/site.xsl"?>`;
  assert.deepEqual(
    sitemap(prefix + `<sitemapindex><sitemap><loc>${origin}/1.xml</loc></sitemap></sitemapindex>`),
    { index: true, urls: [origin + "/1.xml"], rejected: 0 },
  );
  assert.deepEqual(sitemap(prefix + `<urlset><url><loc>${url}</loc></url></urlset>`), {
    index: false,
    urls: [url],
    rejected: 0,
  });
  assert.equal(sitemap(prefix + "<html>not XML</html>"), null);
});

test("focus on one article without folding in the sidebar, other sections or comment form", () => {
  const body = `<header>Header<nav>Links</nav>Menu</header><main><aside>Skip</aside><article>
   <header><h1>A real headline</h1>Newsletter</header><p>First &amp; second</p>
   <nav>Contents</nav><p>${"Deep text ".repeat(80)}Last word</p><footer>Share</footer></article>
   <form>Reply</form></main><h4>Recommended</h4>`;
  const p = page(body);
  assert.match(p.content, /^A real headline First & second Deep text/);
  assert.match(p.content, /Last word$/);
  assert.ok(p.content.length > p.excerpt.length);
  assert.ok(!p.content.includes("Contents"));
  assert.equal(page("<main><article>One</article><article>Two</article></main>").content, "One Two");
  const site = page(body, "", false);
  assert.equal(site.content, undefined);
  assert.equal(site.imageCount, undefined);
  assert.equal(site.schema.articles, undefined);
  assert.deepEqual(site.headings, p.headings);
});

test("only increases that skip an intermediate heading count, with examples and retest", () => {
  const body = `<nav><h5>Navigation</h5></nav><h1>Page</h1><h4>Deep</h4><h2>Section</h2><h3>Topic</h3><h3></h3>`;
  const p = page(body);
  const signals = pageSignals(p, origin);
  assert.deepEqual(signals.jumps, ["H1 → H4 “Deep”"]);
  assert.deepEqual(signals.headingCounts, [1, 1, 2, 1, 1, 0]);
  const first = check(p);
  assert.ok(first.rules.includes("heading-order") && first.rules.includes("heading-empty"));
  const fixed = check(page(body.replace("<h4>Deep</h4>", "<h2>Deep</h2>").replace("<h3></h3>", "")), {
    previous: first,
  });
  for (const rule of ["heading-order", "heading-empty"])
    assert.equal(fixed.changes.find((f) => f.rule === rule).state, "fixed");
  assert.ok(!check(p, { pageOnly: false }).rules.includes("heading-order"));
});

test("field guides count Unicode code points and keep long, absent and repeated metadata distinct", () => {
  const head = (n) =>
    `<title>${"a".repeat(59 + n)}😀</title><meta name="description" content="${"x".repeat(160 + n)}">`;
  const body = "<h1>A helpful story</h1>";
  const exact = page(body, head(0));
  assert.equal(pageSignals(exact, origin).titleLength, 60);
  assert.ok(!check(exact).rules.some((r) => r.endsWith("-length")));
  const first = check(page(body, head(1)), { nexity: true });
  assert.equal(first.findings.find((f) => f.rule === "title-length").severity, "review");
  assert.match(first.findings.find((f) => f.rule === "description-length").fix, /metadata\.description/);
  const absent = check(page(body), { previous: first });
  assert.equal(absent.changes.find((f) => f.rule === "title-length").state, "unverified");
  assert.ok(!check(page(body, head(1) + head(1))).rules.includes("title-length"));
});

test("X cards reuse Open Graph fields and honor explicit overrides", () => {
  const body = "<h1>Our story</h1>";
  const card = '<meta name="twitter:card" content="summary_large_image">';
  const p = page(body, og + card + '<meta name="twitter:title" content="Alternate">');
  assert.deepEqual(pageSignals(p, origin).twitter, {
    card: "summary_large_image",
    title: "Alternate",
    description: "Shared summary",
    image: origin + "/cover.jpg",
  });
  assert.ok(!check(p).rules.includes("twitter-card"));
  assert.ok(!check(page(body, og)).rules.includes("twitter-card"));
  assert.ok(check(page(body, card)).rules.includes("twitter-card"));
  assert.ok(check(page(body, og.replace(url, origin + "/unrelated"))).rules.includes("sharing-url"));
});

test("named links, generic anchors, nofollow and alt coverage are distinct", () => {
  const p = page(`<h1>Our story</h1><a href="/page">Read more</a>
    <a href="/one"><img alt="One"></a><a href="/two" aria-labelledby="label"></a>
    <a href="/file" download><svg><title>Download</title></svg></a>
    <a href="https://elsewhere.test/" rel="nofollow"></a><img><img alt="">`);
  const { links, images } = pageSignals(p, origin);
  assert.deepEqual(links, { internal: 4, external: 1, nofollow: 1, unnamed: 1, generic: 1 });
  assert.equal(p.links[3].download, true);
  assert.deepEqual(images, { total: 3, missing: 1, empty: 1 });
  assert.ok(check(p).rules.includes("link-unnamed"));
  assert.ok(check(p).rules.includes("link-generic"));
});

test("article JSON-LD gaps are recommendations and an intentional noindex still allows link review", () => {
  const body = '<h1>Our story</h1><a href="/privacy">here</a>';
  const graph = (fields) =>
    `<script type="application/ld+json">${JSON.stringify({ "@graph": [{ "@type": ["BlogPosting", "Article"], headline: "Our story", author: { "@id": "#person" }, image: ["/cover.jpg"], ...fields }] })}</script>`;
  const first = check(page(body, og + graph({})));
  assert.match(first.findings.find((f) => f.rule === "schema-article-fields").evidence, /datePublished$/);
  const updated = check(page(body, og + graph({ datePublished: "2026-01-02" })), { previous: first });
  assert.equal(updated.changes.find((f) => f.rule === "schema-article-fields").state, "fixed");
  const restricted = check(page(body, og + '<meta name="robots" content="noindex">'), { nexity: true });
  assert.ok(restricted.rules.includes("link-generic"));
  assert.ok(!restricted.rules.some((r) => r.startsWith("schema")));
  assert.ok(check(page(body, og)).rules.includes("schema-article"));
  assert.ok(!check(page(body, og), { nexity: true }).rules.includes("schema-article"));
});
