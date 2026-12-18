import assert from "node:assert/strict";
import { test } from "node:test";
import { Script } from "node:vm";

import { reviewInput, validateReview } from "./editorial.mjs";
import { headings, siteHeadings } from "./heading-outline.mjs";
import { assess } from "./assessment.mjs";
import { observe } from "./observe.mjs";
import { pageSignals } from "./onpage.mjs";
import { findings, report } from "./report.mjs";
import { suggestedEdits } from "./page-report.mjs";
import { pageSource, table } from "./report-html.mjs";

const origin = "https://example.test";
const url = origin + "/angebote";
const sample = (body) => ({
  ...observe(`<html lang="de"><head><title>Preise und Angebote</title></head><body>${body}</body></html>`, {
    final: url,
  }),
  observed: true,
  url,
  status: 200,
  trail: [],
  google: { allow: true },
});
function runFor(page) {
  return {
    pageOnly: true,
    origin,
    target: url,
    date: "2026-12-01",
    environment: "production",
    coverage: { html: 1, examined: 1, discovered: 1, skipped: 0, unavailable: 0 },
    skipped: [],
    findings: [],
    limits: [],
    documentCount: 0,
    searchCount: 0,
    signals: pageSignals(page, origin),
  };
}

test("English review defaults keep quoted and replacement text in the source language", () => {
  const text = "Die Preise finden Sie hier.";
  const replacement = "Vergleichen Sie die monatlichen Preise.";
  const page = sample("<h1>Angebote</h1><p>" + text + "</p>");
  const run = runFor(page);
  const input = reviewInput(run, page);
  const fix = {
    target: "body",
    priority: "first",
    confidence: "observed",
    action: "Explain the pricing period",
    problem: "The text omits the billing period.",
    impact: "Buyers can compare the monthly fees.",
    before: text,
    after: replacement,
    verify: "Check the labels on the pricing cards.",
  };
  const review = {
    url,
    fingerprint: input.fingerprint,
    intent: {
      query: "Angebote",
      source: "inferred",
      fit: "aligned",
      task: "Compare plans.",
      quote: "Angebote",
      reason: "The page lists plans.",
    },
    quality: {
      assessment: "State the interval.",
      strengths: [],
      gaps: [{ quote: text, reason: fix.problem }],
    },
    fixes: [
      fix,
      {
        ...fix,
        target: "title",
        priority: "optional",
        confidence: "hypothesis",
        before: page.title,
        after: "Monatliche Preise",
      },
    ],
  };
  run.editorial = validateReview(review, input);
  assert.equal(run.editorial.language, "en");
  const html = report(run, [page]);
  assert.equal(assess(run, [page]).score, 90);
  assert.equal(assess(run, [page]).grade, "good");
  assert.match(html, /Why this rating/);
  assert.match(
    html,
    /class="body">\s*<span class="page-source"><a class="source-url" href="https:\/\/example.test\/angebote"/,
  );
  const optional = {
    ...run.editorial,
    fixes: run.editorial.fixes.slice(1),
    quality: { ...run.editorial.quality, gaps: [] },
  };
  assert.equal(assess({ ...run, editorial: optional }, [page]).score, 100);
  for (const part of [
    '<html lang="en">',
    "Suggested edits",
    text,
    replacement,
    "Monatliche Preise",
    fix.impact,
    'id="edit-1" open',
    'id="edit-2">',
    'href="#edit-2"',
    'data-toggle-all=".edit"',
  ])
    assert.ok(html.includes(part), part);
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
    assert.doesNotThrow(() => new Script(script));
  const polish = report({ ...run, editorial: validateReview({ ...review, language: "pl" }, input) }, [page]);
  for (const part of ['<html lang="pl">', "Proponowane zmiany", text, replacement])
    assert.ok(polish.includes(part), part);
});

test("the heading outline is opt-in, preserves order and flags only actual body skips", () => {
  const page = sample(
    '<nav><h4>Menü</h4></nav><h1>Preise</h1><h2>Pläne</h2><h4>Team</h4><h2>FAQ</h2><h3 class="sr-only">Fragen</h3><h3></h3><h4>&lt;script&gt;bad()&lt;/script&gt;</h4>',
  );
  const signals = pageSignals(page, origin);
  const html = headings(page, signals, false);
  assert.match(html, /<details id="heading-tree">/);
  assert.equal((html.match(/class="level"/g) || []).length, 8);
  assert.equal((html.match(/Skipped level ·/g) || []).length, 1);
  assert.match(html, /H2 → H4/);
  assert.match(html, /Pläne.*<ol class="tree-list">.*Team.*FAQ.*Fragen/s);
  assert.match(html, /screen reader only/);
  assert.match(html, /Empty heading/);
  assert.ok(html.includes("&lt;script&gt;bad()&lt;/script&gt;") && !html.includes("<script>"));
  const empty = sample("<p>Hallo</p>");
  assert.doesNotMatch(headings(empty, pageSignals(empty, origin), false), /<details|No skipped/);
});

test("a link preview shows broken and inconclusive destinations first without mutating evidence", () => {
  const page = sample("<h1>Willkommen</h1>");
  page.linkChecks = [200, 200, 200, 200, 503, 404].map((status, i) => ({
    text: "Target " + i,
    url: origin + "/" + i,
    final: origin + "/" + i,
    trail: [],
    status,
    error: status === 503 ? "HTTP 503" : undefined,
  }));
  page.linkCandidates = 6;
  const html = report(runFor(page), [page]);
  assert.ok(html.includes('data-preview="3"'));
  assert.ok(
    html.indexOf("Target 5") < html.indexOf("Target 4") && html.indexOf("Target 4") < html.indexOf("Target 0"),
  );
  assert.equal(page.linkChecks[0].status, 200);
  assert.ok(html.includes('class="broken"') && html.includes('class="unverified"'));
  const rows = Array.from({ length: 11 }, (_, i) => ["Row " + i]);
  assert.match(table(["Text"], rows), /data-preview="5".*Row 10/);
  assert.doesNotMatch(table(["Text"], rows, { limit: 0 }), /data-preview/);
});

test("assessment counts the worst issue per area, prioritizes key paths and separates review flags", () => {
  const page = sample("<h1>Title</h1>");
  const run = runFor(page);
  const rating = (...findings) => assess({ ...run, findings }, [page]);
  const minor = { rule: "description", severity: "medium", url };
  const link = { ...minor, rule: "broken-link" };
  const blocked = { ...minor, rule: "crawl", severity: "high" };
  const flags = [{ ...minor, severity: "review" }, blocked];
  assert.equal(rating(...flags).score, 100);
  const site = rating(...flags, link, link, { ...link, important: true }, minor, minor);
  assert.equal(site.score, 65);
  assert.equal(site.grade, "attention");
  assert.deepEqual(
    site.deductions.map((x) => x.points),
    [25, 10],
  );
  assert.equal(rating({ ...blocked, important: true }).grade, "critical");
  assert.equal(rating({ ...blocked, rule: "all-noindex" }).score, 40);
  assert.equal(assess({ ...run, offline: true }, [page]).score, null);
  assert.equal(assess(run, [{ url, error: "timeout" }]).grade, "unknown");
});

test("score changes require the same scope and verified evidence", () => {
  const page = sample("<h1>Offers</h1>");
  const run = { ...runFor(page), changes: [], since: "2026-11-01" };
  const previousAssessment = assess({ ...run, findings: [{ rule: "description", url, severity: "medium" }] }, [
    page,
  ]);
  const current = { ...run, previousAssessment };
  assert.match(report(current, [page]), /\+10 since last audit/);
  assert.doesNotMatch(report({ ...current, linkLimit: 0 }, [page]), /since last audit/);
  assert.doesNotMatch(report({ ...current, changes: [{ state: "unverified", url }] }, [page]), /since last audit/);
});

test("heading picker includes direct HTML and empty pages, excluding aliases, failures and unsafe addresses", () => {
  const article = sample("<h1>Offers</h1><h4>&lt;/template&gt;&lt;script&gt;bad()&lt;/script&gt;</h4>");
  const blank = { ...sample("<p>Test</p>"), url: origin + "/blank" };
  const pages = [
    article,
    blank,
    { ...article, url: origin + "/alias", final: url },
    { url: origin + "/fail", status: 404 },
    { ...article, url: "javascript:bad()" },
  ];
  const view = siteHeadings(pages, blank.url);
  assert.equal(view.count, 2);
  assert.ok(view.html.includes('value="' + blank.url + '" selected'));
  assert.equal((view.html.match(/<option /g) || []).length, 2);
  assert.match(view.html, /0 headings/);
  assert.match(view.html, /H1 → H4/);
  assert.doesNotMatch(view.html, /javascript:|<script>|\/alias|\/fail/);
  assert.equal(siteHeadings([]), null);
  const html = report({ ...runFor(article), pageOnly: false, signals: undefined }, pages.slice(0, 4));
  assert.match(html, /Page headings/);
  assert.match(html, /<section id="pages">[\s\S]*?data-heading-source/);
  assert.match(html, /data-page=/);
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(script);
});

test("source actions only open validated HTTP pages in isolated tabs", () => {
  for (const value of [
    "javascript:alert(1)",
    "data:text/html,test",
    "https://user:pass@example.test",
    "https://example.test/?token=secret",
  ])
    assert.equal(pageSource(value), "");
  const source = pageSource(url + "?a=1&b=2");
  assert.match(source, /a=1&amp;b=2/);
  assert.match(source, /target="_blank" rel="noopener noreferrer"/);
  assert.match(source, /Open page ↗/);
  assert.match(pageSource(url, true), /Otwórz stronę/);
});

test("only heading recommendations offer the outline and source actions stay in the evidence row", () => {
  for (const rule of [
    "broken-link",
    "description",
    "alt",
    "schema-json",
    "noindex",
    "heading",
    "heading-order",
    "heading-empty",
  ]) {
    const item = {
      url,
      rule,
      severity: "review",
      label: "Review",
      owner: "Editor",
      fix: "Check",
      verify: "Retest",
    };
    const markup = findings([[item]], {});
    assert.equal((markup.match(/class="source-url"/g) || []).length, 1);
    assert.equal((markup.match(/class="open-page"/g) || []).length, 1);
    assert.match(markup, /<td data-label="URL"><span class="page-source compact">/);
    assert.equal(markup.includes("data-heading-source"), rule.startsWith("heading"));
    assert.doesNotMatch(markup, /class="id"/);
  }
  for (const target of ["description", "body", "title", "heading"]) {
    const html = suggestedEdits({
      url,
      fixes: [{ target, priority: "first", before: "Old", after: "New", location: "Page" }],
    });
    assert.equal(html.includes("data-heading-source"), target === "heading");
  }
  const destinations = table(["URL", "Status"], [[url, 200]]);
  assert.match(destinations, /href="https:\/\/example.test\/angebote"/);
  assert.doesNotMatch(destinations, /open-page|data-heading-source/);
});
