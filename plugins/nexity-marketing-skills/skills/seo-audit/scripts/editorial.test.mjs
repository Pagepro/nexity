import assert from "node:assert/strict";
import test from "node:test";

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
        reason: "Names the file type the article covers.",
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
