import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Benchmarks, IndustryBenchmark } from "@/lib/benchmarks/types";

import { toBenchmarksOutput } from "./benchmarks";

const industry = (
  title: string,
  slug: string,
  cycleDays: number,
  overrides: Partial<IndustryBenchmark> = {},
): IndustryBenchmark => ({
  industry: { _id: `industry-${slug}`, title, slug, summary: null },
  winRate: 23,
  cycleDays,
  dealValue: 41_000,
  stakeholders: 5.4,
  sampleSize: 1_333,
  lossReason: "price",
  cycleChange: 0.04,
  trend: "steady",
  ...overrides,
});

const benchmarks: Benchmarks = {
  quarter: "2026-Q2",
  note: null,
  rows: [],
  industries: [
    industry("E-commerce", "ecommerce", 30),
    industry("Education", "education", 98),
    industry("Real estate", "real-estate", 61, { cycleChange: null, trend: null }),
  ],
};

describe("toBenchmarksOutput", () => {
  it("focuses the industry the visitor named and links to its page", () => {
    const output = toBenchmarksOutput(benchmarks, "the education industry");

    assert.equal(output.sourcePath, "/benchmarks/education");
    assert.equal(output.edition, "Q2 2026");
    assert.deepEqual(output.industry, {
      name: "Education",
      path: "/benchmarks/education",
      cycle: "98 days",
      cycleDays: 98,
      winRate: "23%",
      dealValue: "$41K",
      stakeholders: "5.4",
      deals: "1,333",
      trend: "Steady +4%",
    });
  });

  it("matches a name written with other punctuation", () => {
    assert.equal(
      toBenchmarksOutput(benchmarks, "ecommerce").industry?.name,
      "E-commerce",
    );
    assert.equal(toBenchmarksOutput(benchmarks, "Real Estate").industry?.trend, "");
  });

  it("compares every industry, longest cycle first, when none is named or known", () => {
    for (const requested of [undefined, "aerospace"]) {
      const output = toBenchmarksOutput(benchmarks, requested);

      assert.equal(output.industry, null);
      assert.equal(output.sourcePath, "/benchmarks");
      assert.deepEqual(
        output.industries.map(({ name }) => name),
        ["Education", "Real estate", "E-commerce"],
      );
    }
  });

  it("returns nothing to show when no edition is published", () => {
    assert.deepEqual(toBenchmarksOutput(null, "education"), {
      sourcePath: "/benchmarks",
      edition: "",
      industry: null,
      industries: [],
    });
  });
});
