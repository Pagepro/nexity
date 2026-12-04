import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  cleanQuote,
  formatPathLabel,
  formatRouteLabel,
  mergeToolResults,
  parseBeforeAfter,
  resolveRoutePrompts,
  splitQuote,
  summaryToText,
  withQuote,
} from "./utils";

const prompt = (label: string) => ({ label, prompt: `${label}?` });
const DEFAULTS = [prompt("default")];
const SETS = [
  { path: "/pricing", prompts: [prompt("pricing")] },
  { path: "/blog", prompts: [prompt("blog")] },
  { path: "/blog/forecasting", prompts: [prompt("post")] },
  { path: "/", prompts: [prompt("home")] },
];

const labelsFor = (pathname: string) =>
  resolveRoutePrompts(pathname, SETS, DEFAULTS).map((item) => item.label);

describe("resolveRoutePrompts", () => {
  it("uses the set of the exact path, with or without a trailing slash", () => {
    assert.deepEqual(labelsFor("/pricing"), ["pricing"]);
    assert.deepEqual(labelsFor("/pricing/"), ["pricing"]);
    assert.deepEqual(labelsFor("/"), ["home"]);
  });

  it("uses the longest set path the page sits under", () => {
    assert.deepEqual(labelsFor("/blog/win-loss"), ["blog"]);
    assert.deepEqual(labelsFor("/blog/forecasting"), ["post"]);
  });

  it("does not treat a shared prefix as a parent, and never inherits from the homepage", () => {
    assert.deepEqual(labelsFor("/pricing-faq"), ["default"]);
    assert.deepEqual(labelsFor("/enterprise"), ["default"]);
  });
});

describe("formatRouteLabel", () => {
  it("names the page by its first path segment", () => {
    assert.equal(formatRouteLabel("/"), "Home");
    assert.equal(formatRouteLabel("/pricing"), "Pricing");
    assert.equal(formatRouteLabel("/case-studies/finmo"), "Case studies");
  });
});

describe("withQuote / splitQuote", () => {
  it("round-trips a quoted question", () => {
    const text = withQuote("deals going dark", "Explain this.");

    assert.equal(text, "> deals going dark\n\nExplain this.");
    assert.deepEqual(splitQuote(text), {
      quote: "deals going dark",
      question: "Explain this.",
    });
  });

  it("leaves a plain question alone", () => {
    assert.equal(withQuote(null, "Which plan?"), "Which plan?");
    assert.deepEqual(splitQuote("Which plan?"), { quote: null, question: "Which plan?" });
  });

  it("flattens a multi-line selection to one line and caps it", () => {
    assert.equal(cleanQuote("  first\n  second   line ", 12), "first second");
  });
});

describe("formatPathLabel", () => {
  it("names a page by its last segment", () => {
    assert.equal(formatPathLabel("/case-studies/finmo-sales-cycle"), "Finmo sales cycle");
    assert.equal(formatPathLabel("/pricing"), "Pricing");
    assert.equal(formatPathLabel("/"), "Home");
  });
});

describe("parseBeforeAfter", () => {
  it("reads a before and after pair", () => {
    assert.deepEqual(parseBeforeAfter("47 → 32"), { before: 47, after: 32 });
    assert.deepEqual(parseBeforeAfter("4.5 -> 2 days"), { before: 4.5, after: 2 });
  });

  it("returns null for a single value", () => {
    assert.equal(parseBeforeAfter("32%"), null);
    assert.equal(parseBeforeAfter("90 days"), null);
  });
});

describe("summaryToText", () => {
  const summary = {
    title: "Meridian for an 8-seat team",
    points: [
      { label: "Plan", value: "Growth" },
      { label: "Price", value: "$249/mo" },
    ],
    openQuestions: ["Is there a referral programme?"],
    nextStep: "Start the 14-day trial.",
    sourcePaths: ["/pricing"],
    siteUrl: "https://meridian.example/",
    createdOn: "2026-12-04",
  };

  it("writes the summary as plain text with absolute source links", () => {
    assert.equal(
      summaryToText(summary),
      [
        "Meridian for an 8-seat team",
        "Plan: Growth\nPrice: $249/mo",
        "Open questions:\n- Is there a referral programme?",
        "Next step: Start the 14-day trial.",
        "Sources:\nhttps://meridian.example/pricing",
        "From a chat on meridian.example, 2026-12-04. Check prices and terms on the site before you rely on them.",
      ].join("\n\n"),
    );
  });

  it("leaves out the empty parts", () => {
    const text = summaryToText({
      ...summary,
      openQuestions: [],
      nextStep: "",
      sourcePaths: [],
    });

    assert.ok(!text.includes("Open questions"));
    assert.ok(!text.includes("Next step"));
    assert.ok(!text.includes("Sources"));
  });
});

describe("mergeToolResults", () => {
  it("keeps one result per tool, the last one", () => {
    assert.deepEqual(
      mergeToolResults([
        { toolName: "checkIntegrations", output: { totalCount: 1 } },
        { toolName: "findCaseStudies", output: { caseStudies: [] } },
        { toolName: "checkIntegrations", output: { totalCount: 2 } },
      ]),
      [
        { toolName: "findCaseStudies", output: { caseStudies: [] } },
        { toolName: "checkIntegrations", output: { totalCount: 2 } },
      ],
    );
  });

  it("turns one pricing call per plan into a single comparison", () => {
    const [merged, ...rest] = mergeToolResults([
      { toolName: "getPricingAndEstimate", output: { requestedPlanName: "Starter" } },
      { toolName: "getPricingAndEstimate", output: { requestedPlanName: "Growth" } },
    ]);

    assert.deepEqual(merged.output, { requestedPlanName: null });
    assert.equal(rest.length, 0);
  });

  it("leaves a single pricing call focused on its plan", () => {
    const results = [
      { toolName: "getPricingAndEstimate", output: { requestedPlanName: "Growth" } },
    ];

    assert.deepEqual(mergeToolResults(results), results);
  });
});
