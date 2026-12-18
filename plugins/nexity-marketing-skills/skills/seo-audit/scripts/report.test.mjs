import assert from "node:assert/strict";
import { test } from "node:test";
import { Script } from "node:vm";

import { reviewInput, validateReview } from "./editorial.mjs";
import { headings } from "./heading-outline.mjs";
import { observe } from "./observe.mjs";
import { pageSignals } from "./onpage.mjs";
import { report } from "./report.mjs";
import { table } from "./report-html.mjs";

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
    quality: { assessment: "State the interval.", strengths: [], gaps: [{ quote: text, reason: fix.problem }] },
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
