import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findPageHeadingHeroIndex, hasPageHeadingHero } from "./page-heading";

const heading = { _type: "block", style: "section-heading-xl" };
const paragraph = { _type: "block", style: "body-3" };
const hero = (content: unknown) => ({ _type: "hero", content });

describe("findPageHeadingHeroIndex", () => {
  it("picks the first hero that has a heading", () => {
    const sections = [{ _type: "stats" }, hero([paragraph, heading]), hero([heading])];

    assert.equal(findPageHeadingHeroIndex(sections), 1);
  });

  it("skips a hero with paragraphs only, so the page renders its own h1", () => {
    assert.equal(findPageHeadingHeroIndex([hero([paragraph])]), -1);
    assert.equal(hasPageHeadingHero([hero([paragraph])]), false);
    assert.equal(hasPageHeadingHero([hero(null)]), false);
  });

  it("falls through to a later hero that has a heading", () => {
    assert.equal(findPageHeadingHeroIndex([hero([paragraph]), hero([heading])]), 1);
  });

  it("handles missing sections", () => {
    assert.equal(findPageHeadingHeroIndex(null), -1);
    assert.equal(hasPageHeadingHero([null, undefined]), false);
  });
});
