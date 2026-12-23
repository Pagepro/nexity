import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";

import { buildReviewPage } from "../skills/blog-post-update/scripts/review.mjs";
import { buildReport as alts } from "../skills/generate-alts/scripts/report.mjs";
import { buildReport as links } from "../skills/internal-links/scripts/report.mjs";
import { report } from "../skills/seo-audit/scripts/report.mjs";
import { reportPage } from "../skills/sanity-module-catalog/scripts/nexity-report.mjs";

const template = (path) => readFileSync(new URL("../skills/" + path, import.meta.url), "utf8");
const brand = template("brand-kit/html-template.html");
const logo = brand.match(/<a class="brand"[^>]*>(<svg.*?<\/svg>)/)[1];
const tokens = brand.match(/:root\{([^}]+)\}/)[1].match(/--[\w-]+:[^;]+;/g);

function checkDesign(html, name) {
  for (const token of tokens) assert.ok(html.includes(token), name + " lost " + token);
  assert.ok(html.includes(logo), name + " lost the wordmark");
  for (const part of ["topbar", "sidenav", "sheet", "masthead", "footer"]) {
    assert.ok(html.includes(`class="${part}`), name + " needs " + part);
  }
  assert.ok(html.includes("Made with Nexity Skills"));
  assert.ok(html.includes("@media print"));
}

test("Brand Kit, comparison and contradiction templates share the report identity", () => {
  for (const file of ["brand-kit/compare-template.html", "site-contradictions/report-template.html"]) {
    checkDesign(template(file), file);
  }
});

const date = "2026-12-17T16:30:22.058Z";
const origin = "https://example.test";
const run = {
  origin,
  target: origin + "/",
  date,
  environment: "unknown",
  documentCount: 0,
  searchCount: 0,
  limits: [],
  skipped: [],
  findings: [],
  coverage: { discovered: 1, examined: 1, html: 0, skipped: 0, unavailable: 1 },
};

function checkPage(html, name) {
  checkDesign(html, name);
  assert.ok(html.includes('class="figures"'));
  assert.ok(html.includes(`class="skill">/${name}<`));
  assert.ok(html.includes("data:font/woff2;base64,d09GMg"));
  assert.ok(!/<link [^>]*href="https?:|<script [^>]*src=/.test(html));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "duplicate ID in " + name);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(id), name + " has a broken link to #" + id);
  }
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(script);
}

test("standalone skill reports match Brand Kit and have working section targets", () => {
  const pages = {
    "seo-audit": report(run, []),
    "internal-links": links({ meta: { site: origin, generatedAt: date }, sources: [], items: [], rejected: [] }),
    "generate-alts": alts(
      {
        dataset: "test",
        generatedAt: date,
        usages: [],
        counts: { usages: 0, missing: 0, hasAlt: 0, decorative: 0 },
      },
      {},
    ),
    "blog-post-update": buildReviewPage({
      title: "Example",
      url: origin,
      route: "post",
      before: "",
      candidate: "Test",
      candidateHash: "test",
      metadata: [],
      blockers: [],
      findings: [],
      unchecked: ["pending"],
      counts: { changed: 0, added: 1, removed: 0, formatting: 0, same: 0 },
      validated: true,
    }),
    "sanity-module-catalog": reportPage({
      skill: "sanity-module-catalog",
      title: "Sections",
      meta: "Test",
      ledeHtml: "Test",
      figures: [[1, "section", "overview"]],
      nav: [["Catalog", [["overview", "At a glance"]]]],
      contentHtml: "",
    }),
  };
  for (const [name, html] of Object.entries(pages)) checkPage(html, name);
  assert.ok(pages["seo-audit"].includes("No HTML available to assess"));
  for (const name of ["internal-links", "generate-alts"]) {
    for (const id of ["search", "results", "count", "copy", "download"])
      assert.ok(pages[name].includes(`id="${id}"`));
  }
});

test("SEO priorities link to grouped evidence, with conditional verification and preview sections", () => {
  const finding = {
    url: origin + "/",
    owner: "Sanity",
    severity: "review",
    rule: "robots",
    label: "Check robots",
    evidence: "</code><script>bad()</script>",
    fix: "Review",
    verify: "Check again",
    state: "persistent",
  };
  const html = report(
    {
      ...run,
      findings: [finding, { ...finding, url: origin + "/other" }],
      changes: [],
      since: date,
      preview: {},
      model: { documents: 1, expectedInSitemap: 0, excerpt: 0, summary: 0, missingDescription: 0 },
      skipped: [{ url: origin + "/blocked", reason: "robots" }],
    },
    [{ url: origin + "/", doc: { brand: "<script>bad()</script>" }, preview: { url: origin + "/", status: 200 } }],
  );
  checkPage(html, "seo-audit");
  assert.ok(!html.includes("<script>bad()"));
  assert.ok(html.includes('href="#issue-1"') && !html.includes('href="#issue-2"'));
  for (const id of ["changes", "sanity", "preview", "skipped"]) assert.ok(html.includes(`href="#${id}"`));
  assert.ok(html.includes("2 still open"));
  assert.ok(html.includes("font-src data:"));
});
