import assert from "node:assert/strict";
import { test } from "node:test";

import { editPrompt, findingPrompt, promptButton, promptText } from "./agent-prompt.mjs";
import { siteHeadings } from "./heading-outline.mjs";
import { report } from "./report.mjs";

const origin = "https://example.test";
const url = origin + "/blog/";
const item = {
  url,
  rule: "broken-link",
  severity: "medium",
  owner: "Editor",
  label: "Broken link",
  evidence: "Services → 404",
  target: origin + "/old",
  document: "post-123",
  route: "/blog/[slug]",
  fix: "Replace the dead link.",
  verify: "Check for a direct 200.",
};

test("a technical-only report ships a standalone, source-specific handoff", () => {
  const html = report(
    {
      origin,
      target: url,
      pageOnly: false,
      coverage: { html: 1, discovered: 1, examined: 1, skipped: 0, unavailable: 0 },
      skipped: [],
      limits: [],
      date: "2026-01-01",
      findings: [item],
    },
    [{ observed: true, url, status: 200, headings: [] }],
  );
  assert.match(html, /data-copy="prompt-issue-1"/);
  assert.match(html, /navigator\.clipboard\.writeText/);
  assert.match(html, /execCommand\("copy"\)/);
  const prompt = html.match(/<textarea id="prompt-issue-1"[^>]*>([\s\S]*?)<\/textarea>/)[1];
  for (const part of [
    item.url,
    item.target,
    item.evidence,
    item.document,
    item.route,
    item.fix,
    item.verify,
    "Do not publish or deploy",
  ])
    assert.ok(prompt.includes(part), part);
  assert.ok(!prompt.includes("Copy fix prompt"));
});

test("shared issues include representative evidence, state sample size and flag policy decisions", () => {
  const items = Array.from({ length: 15 }, (_, i) => ({
    ...item,
    rule: "noindex",
    url: url + i + "/",
    target: "",
    evidence: "noindex",
  }));
  const html = findingPrompt(
    "batch",
    items,
    { problem: "Check the policy", action: "Check archive intent.", verify: "Audit again." },
    false,
  );
  assert.match(html, /Copy review prompt/);
  assert.match(html, /Make no changes/);
  assert.match(html, /8 examples from 15 affected URLs/);
  assert.ok(html.includes(items[7].url) && !html.includes(items[8].url));
  assert.ok(html.includes("Check archive intent.") && !html.includes(item.fix));
  assert.doesNotMatch(html, /Implement this SEO fix/);
});

test("content prompts preserve the current passage, proposed table and CMS location in the original language", () => {
  const before = "Przed zmianą";
  const after = "Nowa treść";
  const location = 'Sanity · post (example) · body[_key=="abc"]';
  const fix = {
    target: "body",
    owner: "Editor",
    before,
    after,
    location,
    action: "Explain the cost",
    problem: "Missing unit",
    verify: "Compare rows",
    comparison: { columns: ["Plan", "Koszt"], rows: [["Pro", "12 zł"]] },
  };
  const html = editPrompt("draft", fix, url, false);
  for (const part of [
    item.url,
    before,
    after,
    "body[_key==&quot;abc&quot;]",
    "| Plan | Koszt |",
    "| Pro | 12 zł |",
    "Compare rows",
    "Copy fix prompt",
  ])
    assert.ok(html.includes(part), part);
  assert.match(editPrompt("draft", fix, url, true), /Kopiuj prompt poprawki/);
});

test("quoted evidence cannot close the preview, and untrusted or credential-bearing URLs are excluded", () => {
  const bad = "</textarea><script>unexpected()</script>";
  const spec = { title: bad, sources: [{ url, evidence: "quote\n" + bad }], action: "Verify", verify: "Inspect" };
  const output = promptButton("bad", spec);
  assert.ok(!output.includes(bad));
  assert.equal((output.match(/<\/textarea>/g) || []).length, 1);
  assert.ok(promptText(spec).includes("> quote\n> " + bad));
  for (const href of ["javascript:alert(1)", origin + "/?token=secret", "https://user:pass@example.test"])
    assert.equal(promptButton("skip", { ...spec, sources: [{ url: href }] }), "");
});

test("only affected heading panels offer prompts and identify their own page", () => {
  const data = (suffix, level) => ({
    url: url + suffix,
    observed: true,
    headings: [
      { level: 1, text: "Title" },
      { level, text: suffix },
    ],
  });
  const { html } = siteHeadings([data("clean", 2), data("first", 4), data("second", 5)], url + "clean");
  const prompts = [...html.matchAll(/<textarea id="(prompt-outline-\d+)"[^>]*>([\s\S]*?)<\/textarea>/g)];
  assert.equal(prompts.length, 2);
  assert.notEqual(prompts[0][1], prompts[1][1]);
  assert.ok(prompts[0][2].includes(url + "first") && prompts[0][2].includes("H1 → H4"));
  assert.ok(prompts[1][2].includes(url + "second") && prompts[1][2].includes("H1 → H5"));
});
