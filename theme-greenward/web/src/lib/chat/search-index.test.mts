import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filterSearchIndex, type SearchIndexItem } from "./search-index";

const SAMPLE_ITEMS: SearchIndexItem[] = [
  {
    id: "page-pricing",
    kind: "page",
    title: "Pricing",
    subtitle: "Starter, Growth, and Enterprise plans",
    path: "/pricing",
    keywords: "pricing plans seats monthly annual starter growth enterprise",
  },
  {
    id: "int-gong",
    kind: "integration",
    title: "Gong",
    subtitle: "Native integration",
    badge: "Comms",
    path: "/features",
    keywords: "gong calls recording conversation intelligence comms",
  },
  {
    id: "cs-nanodea",
    kind: "case-study",
    title: "How Nanodea increased their win rate by 42% in one quarter",
    subtitle: "SaaS customer story",
    badge: "42% win rate",
    path: "/case-studies/nanodea-win-rate",
    keywords: "nanodea saas win rate pipeline",
  },
];

describe("filterSearchIndex", () => {
  it("prioritizes exact and prefix title matches", () => {
    const hits = filterSearchIndex(SAMPLE_ITEMS, "pric");
    assert.equal(hits[0]?.id, "page-pricing");
  });

  it("finds native integrations by name", () => {
    const hits = filterSearchIndex(SAMPLE_ITEMS, "gong");
    assert.equal(hits[0]?.id, "int-gong");
  });

  it("finds customer case studies by company name or industry", () => {
    const hits = filterSearchIndex(SAMPLE_ITEMS, "nanodea");
    assert.equal(hits[0]?.id, "cs-nanodea");
  });

  it("returns empty array for empty or single-character queries", () => {
    assert.deepEqual(filterSearchIndex(SAMPLE_ITEMS, ""), []);
    assert.deepEqual(filterSearchIndex(SAMPLE_ITEMS, "a"), []);
  });
});
