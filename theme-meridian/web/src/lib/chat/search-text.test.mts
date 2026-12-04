import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chunkMarkdown,
  plainText,
  scoreChunk,
  searchTerms,
  snippet,
} from "./search-text";

const PAGE = `---
title: "Pricing"
---

# Pricing

## Plans

### Growth (Most popular)

Monthly: $249 /mo

- 10 team seats

[Start free trial](https://app.example.com/signup)

### Do you support SSO?

**Yes.** SAML 2.0 on the Enterprise plan.
`;

describe("searchTerms", () => {
  it("lowercases, drops short words and repeats", () => {
    assert.deepEqual(searchTerms("Is SSO on the SSO plan?"), ["sso", "the", "plan"]);
  });

  it("keeps non-English letters", () => {
    assert.deepEqual(searchTerms("cena planu Growth łącznie"), [
      "cena",
      "planu",
      "growth",
      "łącznie",
    ]);
  });
});

describe("plainText", () => {
  it("drops the frontmatter, link targets and emphasis marks", () => {
    const text = plainText(PAGE);

    assert.ok(!text.includes("title:"));
    assert.ok(!text.includes("app.example.com"));
    assert.ok(text.includes("Start free trial"));
    assert.ok(text.includes("Yes. SAML 2.0"));
  });
});

describe("chunkMarkdown", () => {
  it("makes one chunk per heading that has text under it", () => {
    assert.deepEqual(chunkMarkdown(PAGE), [
      {
        heading: "Growth (Most popular)",
        text: "Monthly: $249 /mo - 10 team seats Start free trial",
      },
      { heading: "Do you support SSO?", text: "Yes. SAML 2.0 on the Enterprise plan." },
    ]);
  });
});

describe("scoreChunk", () => {
  it("weighs a heading match above a body match", () => {
    const [growth, sso] = chunkMarkdown(PAGE);

    assert.equal(scoreChunk(sso, ["sso"]), 3);
    assert.equal(scoreChunk(growth, ["seats"]), 1);
    assert.equal(scoreChunk(growth, ["sso"]), 0);
  });
});

describe("snippet", () => {
  it("cuts long text and marks the cut", () => {
    assert.equal(snippet("abcdef", 10), "abcdef");
    assert.equal(snippet("abc def ghi", 8), "abc def…");
  });
});
