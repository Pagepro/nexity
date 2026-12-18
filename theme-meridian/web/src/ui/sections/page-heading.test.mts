import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { markPageHeading } from "@/ui/RichText/heading-blocks";

import { findPageHeadingSectionIndex, hasPageHeadingSection } from "./page-heading";

const heading = { _type: "block", style: "section-heading-xl" };
const paragraph = { _type: "block", style: "body-3" };
const hero = (content: unknown) => ({ _type: "hero", content });

describe("findPageHeadingSectionIndex", () => {
  it("picks the first section that has a heading, whatever its type", () => {
    const sections = [
      { _type: "logos-carousel" },
      { _type: "text-block", content: [paragraph, heading] },
      hero([heading]),
    ];

    assert.equal(findPageHeadingSectionIndex(sections), 1);
  });

  it("skips a section with paragraphs only, so the page renders its own h1", () => {
    assert.equal(findPageHeadingSectionIndex([hero([paragraph])]), -1);
    assert.equal(hasPageHeadingSection([hero([paragraph])]), false);
    assert.equal(hasPageHeadingSection([hero(null)]), false);
  });

  it("falls through to a later section that has a heading", () => {
    assert.equal(findPageHeadingSectionIndex([hero([paragraph]), hero([heading])]), 1);
  });

  it("skips a section that renders nothing while its list is empty", () => {
    const emptyPricing = { _type: "pricing", content: [heading], plans: [] };
    const pricing = { _type: "pricing", content: [heading], plans: [{ _key: "plan" }] };

    assert.equal(findPageHeadingSectionIndex([emptyPricing, pricing]), 1);
    assert.equal(hasPageHeadingSection([{ _type: "faq", content: [heading] }]), false);
  });

  it("skips a layout that leaves the content out", () => {
    const stats = { _type: "stats", content: [heading], stats: [{ _key: "stat" }] };

    assert.equal(hasPageHeadingSection([{ ...stats, layout: "band" }]), false);
    assert.equal(hasPageHeadingSection([{ ...stats, layout: "default" }]), true);
  });

  it("counts a benchmark table: it shows its heading with no rows too", () => {
    assert.equal(
      findPageHeadingSectionIndex([{ _type: "benchmark-table", content: [heading] }]),
      0,
    );
  });

  it("handles missing sections", () => {
    assert.equal(findPageHeadingSectionIndex(null), -1);
    assert.equal(hasPageHeadingSection([null, undefined]), false);
  });
});

describe("markPageHeading", () => {
  it("flags the first heading only and leaves the input untouched", () => {
    const blocks = [paragraph, heading, heading];
    const marked = markPageHeading(blocks);

    assert.deepEqual(
      marked.map((block) => "isPageHeading" in block),
      [false, true, false],
    );
    assert.equal("isPageHeading" in heading, false);
  });

  it("returns content without a heading as it is", () => {
    const blocks = [paragraph];

    assert.equal(markPageHeading(blocks), blocks);
  });
});
