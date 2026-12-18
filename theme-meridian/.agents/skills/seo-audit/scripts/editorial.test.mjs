import assert from "node:assert/strict";
import test from "node:test";

import { priorities } from "./report.mjs";
import { suggestedEdits } from "./page-report.mjs";
import { matchFields, reviewInput, validateReview } from "./editorial.mjs";

const run = { pageOnly: true };
const page = {
  observed: true,
  url: "https://example.test/blog/reports",
  title: "Using reports",
  description: "An introduction to reports.",
  headings: [{ level: 1, text: "Export a report" }],
  content: "Export a report Our platform has several exports. Open a report and choose Download, then CSV.",
  search: { queries: ["report formats", "csv reports"] },
};

function proposal(input) {
  return {
    url: input.url,
    fingerprint: input.fingerprint,
    intent: {
      query: "how to export a CSV",
      source: "inferred",
      task: "Get the CSV file.",
      fit: "partial",
      quote: "Export a report",
      reason: "The heading promises a procedure, but the introduction delays the instructions.",
    },
    quality: {
      assessment: "The final sentence gives the exact steps.",
      strengths: [{ quote: "choose Download, then CSV", reason: "These are button labels." }],
      gaps: [{ quote: "Our platform has several exports.", reason: "This tells the reader little." }],
    },
    fixes: [
      {
        target: "title",
        action: "Name the file format in the title",
        before: page.title,
        after: "How to export a report as CSV",
        priority: "next",
        confidence: "observed",
        problem: "The title leaves out CSV.",
        impact: "People looking for a CSV export can recognize this guide.",
        verify: "Check the HTML title includes CSV.",
      },
    ],
  };
}

test("single-page review requires actual page text and stays separate from site and offline runs", () => {
  assert.equal(reviewInput({ ...run, offline: true }, page), null);
  assert.equal(reviewInput({ pageOnly: false }, page), null);
  assert.equal(reviewInput(run, undefined), null);
  assert.equal(reviewInput(run, { ...page, observed: false }), null);
  assert.equal(reviewInput(run, { ...page, content: "  " }), null);
  const content = "x".repeat(9000) + " Later evidence.";
  const input = reviewInput(run, { ...page, content });
  assert.equal(input.content, content);
  const draft = proposal(input);
  draft.quality.strengths[0].quote = "Later evidence.";
  draft.quality.gaps = [];
  assert.equal(validateReview(draft, JSON.parse(JSON.stringify(input))).fixes[0].owner, "Editor");
});

test("rejects reviews for a different URL, stale page copy, or edited review input", () => {
  const input = reviewInput(run, page);
  const draft = proposal(input);
  assert.throws(() => validateReview({ ...draft, url: page.url + "/" }, input), /URL or fingerprint/);
  const changed = reviewInput(run, { ...page, content: page.content + " Updated." });
  assert.throws(() => validateReview(draft, changed), /fingerprint/);
  assert.throws(() => validateReview(draft, { ...input, title: "Altered" }), /fingerprint/);
});

test("user targets take priority and a Search Console query needs an exact observation", () => {
  const input = reviewInput(run, page, "csv reports");
  const draft = proposal(input);
  assert.throws(() => validateReview(draft, input), /user's exact/);
  draft.intent = { ...draft.intent, source: "user", query: "csv reports" };
  assert.equal(validateReview(draft, input).intent.source, "user");
  const inferred = reviewInput(run, page);
  const review = proposal(inferred);
  review.intent.source = "search-console";
  assert.throws(() => validateReview(review, inferred), /absent/);
  review.intent.query = "report formats";
  assert.equal(validateReview(review, inferred).intent.query, "report formats");
});

test("only matching published documents get Sanity edit locations", () => {
  const doc = { type: "post", id: "post-123", collisions: [] };
  const input = reviewInput({ ...run, nexity: true }, { ...page, doc });
  const result = validateReview(proposal(input), input);
  assert.match(result.fixes[0].location, /post-123.*metadata\.seoTitle/);
  assert.match(input.locations.description.location, /metadata\.description/);
  assert.match(input.locations.heading.location, /metadata\.title/);
  const ambiguous = { ...page, doc: { ...doc, collisions: ["post-234"] } };
  for (const other of [reviewInput(run, page), reviewInput({ ...run, nexity: true }, ambiguous)]) {
    assert.doesNotMatch(validateReview(proposal(other), other).fixes[0].location, /Sanity/);
  }
});

test("edits require grounded quotes, exact targets, unique changes and verification", () => {
  const input = reviewInput(run, page);
  const draft = proposal(input);
  for (const patch of [
    { before: "Invented" },
    { target: "body", before: "a" },
    { target: "heading", before: "Export" },
    { after: page.title },
    { after: "" },
    { verify: "" },
    { location: "Sanity: hidden.draft" },
    { target: "toString" },
  ]) {
    const fixes = [{ ...draft.fixes[0], ...patch }];
    assert.throws(() => validateReview({ ...draft, fixes }, input), /fixes/);
  }
  assert.throws(() => validateReview({ ...draft, fixes: [...draft.fixes, ...draft.fixes] }, input), /repeat/);
  assert.throws(() => validateReview({ ...draft, fixes: [] }, input), /include a proposed edit/);
  draft.quality.gaps[0].quote = "An invented passage";
  assert.throws(() => validateReview(draft, input), /gaps.*quote/);
  draft.quality.gaps = [];
  draft.intent.fit = "aligned";
  draft.fixes = [];
  assert.deepEqual(validateReview(draft, input).fixes, []);
});

test("allows supplying missing metadata and replacing exact headings or passages", () => {
  const input = reviewInput(run, { ...page, description: undefined });
  const draft = proposal(input);
  const fix = draft.fixes[0];
  draft.fixes = [
    { ...fix, target: "description", before: "" },
    { ...fix, target: "heading", before: "Export a report" },
    { ...fix, target: "body", before: "Our platform has several exports." },
  ];
  assert.equal(validateReview(draft, input).fixes.length, 3);
});

test("published fields match unique passages and never inject unrelated CMS text", () => {
  const block = (_key, text) => ({ _type: "block", _key, children: [{ _type: "span", text }] });
  const doc = { type: "post", id: "p1", collisions: [] };
  const published = {
    _type: "post",
    body: [block("intro", "Our platform has several exports."), block("other", "This field is not on the page.")],
  };
  const runPage = { ...page, doc };
  const located = (fields) =>
    reviewInput({ ...run, nexity: true }, { ...runPage, fieldMatches: matchFields(runPage, fields) });
  const input = located(published);
  const review = proposal(input);
  review.fixes[0] = { ...review.fixes[0], target: "body", before: "platform has several exports." };
  const resolve = (data) => validateReview({ ...review, fingerprint: data.fingerprint }, data).fixes[0].location;
  assert.equal(resolve(input), 'Sanity · post (p1) · body[_key=="intro"]');
  assert.ok(!JSON.stringify(input).includes("This field is not on the page."));
  assert.doesNotMatch(resolve(located({ ...published, excerpt: published.body[0].children[0].text })), /_key/);
  const sections = [{ _key: "hero", content: published.body }];
  const fields = matchFields(page, { _type: "page", sections });
  assert.equal(fields[0].path, 'sections[_key=="hero"].content[_key=="intro"]');
  assert.deepEqual(matchFields({ ...page, content: page.content.repeat(2) }, published), []);
});

test("preserves evidence and separates priority, diagnosis and impact", () => {
  const input = reviewInput(run, page);
  const review = proposal(input);
  const original = review.fixes[0];
  const check = (patch) => validateReview({ ...review, fixes: [{ ...original, ...patch }] }, input);
  const comparison = {
    columns: ["Plan", "Cost"],
    rows: [
      ["One", "$1"],
      ["Two", "$2"],
    ],
  };
  const body = { target: "body", before: "Our platform has several exports.", comparison };
  const item = check({ ...body, evidence: ["Export a report"] }).fixes[0];
  assert.deepEqual(item.comparison, comparison);
  assert.deepEqual(item.evidence, ["Export a report"]);
  for (const patch of [
    { confidence: "100%" },
    { priority: "urgent" },
    { impact: "" },
    { problem: "" },
    { impact: original.problem },
    { evidence: ["An invented quotation"] },
    { comparison },
    { ...body, comparison: { ...comparison, rows: [["x", "y"]] } },
    { ...body, comparison: { ...comparison, rows: [["x", "y"], ["z"]] } },
    { ...body, comparison: { ...comparison, columns: ["|", "cost"] } },
    { ...body, comparison: { ...comparison, columns: ["a\nb", "cost"] } },
  ])
    assert.throws(() => check(patch), /fixes/);
  const missing = { ...review, fixes: [], needsEvidence: "Confirm the export labels in the current app." };
  assert.equal(validateReview(missing, input).fixes.length, 0);
  assert.throws(() => validateReview({ ...missing, needsEvidence: " " }, input), /needsEvidence/);
  assert.throws(() => validateReview({ ...review, language: "<tag>" }, input), /report labels/);
});

test("priorities put confirmed technical issues first and keep experiments out of the brief", () => {
  const input = reviewInput(run, page);
  const draft = proposal(input);
  const title = { ...draft.fixes[0], priority: "optional", confidence: "hypothesis" };
  const first = {
    ...title,
    priority: "first",
    target: "body",
    before: "Our platform has several exports.",
    action: "Show both formats",
  };
  const review = { ...draft, fixes: [title, first] };
  const editorial = validateReview(review, input);
  assert.equal(editorial.fixes[0].action, first.action);
  assert.throws(() => validateReview({ ...draft, fixes: [first, first] }, input), /first priority/);
  const technical = (severity) => [
    { url: page.url, rule: severity, label: severity, severity, evidence: "sample" },
  ];
  const groups = [technical("high"), technical("medium"), technical("review")];
  const model = { origin: "https://example.test", editorial };
  assert.deepEqual(
    priorities(groups, model).map((item) => item.id),
    ["issue-1", "issue-2", "edit-1"],
  );
  assert.deepEqual(priorities([technical("review")], { ...model, editorial: { fixes: [title] } }), []);
  assert.equal(priorities(groups, { ...model, editorial: undefined }).length, 3);
});

test("technical explanations only annotate real findings and cannot set severity", () => {
  const input = reviewInput(run, page);
  const draft = proposal(input);
  const note = {
    rule: "heading-order",
    problem: "Skipped H2",
    impact: "The parent section is unclear.",
    action: "Review heading levels.",
    verify: "Read the new outline.",
  };
  const check = (...technical) =>
    validateReview({ ...draft, technical }, input, [{ rule: "heading-order", severity: "review" }]);
  assert.deepEqual(check(note).technical, [note]);
  for (const patch of [{ rule: "invented" }, { impact: "" }, { severity: "high" }])
    assert.throws(() => check({ ...note, ...patch }), /technical/);
  assert.throws(() => check(note, note), /distinct/);
});

test("renders a safe, copyable comparison and preserves the page language of the draft", () => {
  const input = reviewInput(run, page);
  const review = proposal(input);
  review.language = "pl";
  const bad = "</textarea><script>alert(1)</script>";
  Object.assign(review.fixes[0], {
    target: "body",
    before: "Our platform has several exports.",
    problem: bad,
    after: "Use the format that suits your workflow.",
    comparison: {
      columns: ["Format", "Use"],
      rows: [
        ["CSV", "Spreadsheet"],
        ["JSON", bad],
      ],
    },
  });
  const html = suggestedEdits(validateReview(review, input));
  assert.ok(html.includes("W drugiej kolejności") && html.includes("Widoczne na stronie"));
  assert.ok(html.includes("Use the format") && html.includes("Kopiuj z tabelą"));
  assert.ok(!html.includes(bad));
  assert.ok(html.includes("&lt;/textarea&gt;&lt;script&gt;"));
  assert.ok(html.includes("<table>") && html.includes("| Format | Use |\n| --- | --- |\n| CSV | Spreadsheet |"));
});
