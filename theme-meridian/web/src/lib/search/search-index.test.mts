import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildSearchIndex, filterSearchIndex } from "./search-index";

const RAW = {
  pages: [
    { _id: "home", title: null, slug: "/", description: "Revenue intelligence" },
    {
      _id: "pricing",
      title: "Pricing",
      slug: "/pricing",
      description: "Plans and seats",
    },
    { _id: "missing", title: "Not found", slug: "404", description: null },
    { _id: "untitled", title: null, slug: "/draft", description: null },
  ],
  listings: [
    { _id: "blog", _type: "blog-listing-page", title: "Blog", description: null },
    { _id: "other", _type: "unknown-listing", title: "Other", description: null },
  ],
  caseStudies: [
    {
      _id: "finmo",
      title: "How Finmo shortened their sales cycle by 32%",
      slug: "finmo-sales-cycle",
      description: "Deals were stalling in proposal",
      badge: "Fintech",
    },
    { _id: "no-slug", title: "No slug", slug: null },
  ],
  posts: [
    { _id: "post", title: "Win/loss reviews that work", slug: "win-loss", badge: null },
  ],
  industries: [
    {
      _id: "industry-insurance",
      title: "Insurance",
      slug: "insurance",
      description: "Carriers and brokers.",
    },
  ],
  episodes: [
    { _id: "episode", title: "One pipeline number", slug: "one-number", badge: "Ep. 4" },
  ],
};

const INDEX = buildSearchIndex(RAW);
const idsFor = (query: string) =>
  filterSearchIndex(INDEX, query, 5).map((item) => item.id);

describe("buildSearchIndex", () => {
  it("gives every document its public path", () => {
    assert.deepEqual(
      INDEX.map((item) => [item.id, item.path]),
      [
        ["home", "/"],
        ["pricing", "/pricing"],
        ["blog", "/blog"],
        ["finmo", "/case-studies/finmo-sales-cycle"],
        ["post", "/blog/win-loss"],
        ["episode", "/podcast/one-number"],
        ["industry-insurance", "/benchmarks/insurance"],
      ],
    );
  });

  it("names an untitled homepage and skips what has no title, slug or known path", () => {
    assert.equal(INDEX[0].title, "Home");
    assert.ok(
      !INDEX.some((item) =>
        ["missing", "untitled", "other", "no-slug"].includes(item.id),
      ),
    );
  });
});

describe("filterSearchIndex", () => {
  it("puts a title prefix first", () => {
    assert.equal(idsFor("pric")[0], "pricing");
  });

  it("matches a name inside a title, a category and a description", () => {
    assert.deepEqual(idsFor("finmo"), ["finmo"]);
    assert.deepEqual(idsFor("fintech"), ["finmo"]);
    assert.deepEqual(idsFor("stalling"), ["finmo"]);
  });

  it("needs every word of a short query", () => {
    assert.deepEqual(idsFor("finmo pricing"), []);
  });

  it("lets a long query miss some words", () => {
    assert.deepEqual(idsFor("how did finmo shorten sales cycle"), ["finmo"]);
  });

  it("ranks a page above an article on an equal match", () => {
    assert.deepEqual(idsFor("blog"), ["blog", "post"]);
  });

  it("returns nothing for an empty or one-character query", () => {
    assert.deepEqual(idsFor(""), []);
    assert.deepEqual(idsFor("a"), []);
  });
});
