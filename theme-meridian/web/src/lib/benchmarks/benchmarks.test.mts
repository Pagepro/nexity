import assert from "node:assert/strict";
import test from "node:test";

import {
  averageFigures,
  buildBenchmarks,
  buildTrend,
  cycleTrend,
  previousQuarter,
  yearEarlier,
} from "./calc.ts";
import {
  cycleCommentary,
  formatBenchmarkValue,
  formatQuarter,
  formatDaysDifference,
  formatPointsDifference,
  formatShortQuarter,
} from "./format.ts";
import type { BenchmarkRecord } from "./types.ts";

const record = (overrides: Partial<BenchmarkRecord>): BenchmarkRecord => ({
  _id: "record",
  industry: "fintech",
  quarter: "2026-Q2",
  companySize: "1-50",
  region: "dach",
  winRate: 20,
  cycleDays: 60,
  dealValue: 40_000,
  stakeholders: 5,
  lossReason: "price",
  sampleSize: 100,
  ...overrides,
});

const fintech = { _id: "fintech", title: "Fintech", slug: "fintech", summary: null };

const build = (records: BenchmarkRecord[], quarter = "2026-Q2") =>
  buildBenchmarks({ quarter, note: null, industries: [fintech], records });

test("averages are weighted by the number of deals", () => {
  const figures = averageFigures([
    record({ cycleDays: 50, sampleSize: 300, lossReason: "price" }),
    record({ cycleDays: 90, sampleSize: 100, lossReason: "competitor" }),
  ]);

  assert.equal(figures?.cycleDays, 60);
  assert.equal(figures?.sampleSize, 400);
  assert.equal(figures?.lossReason, "price");
  assert.equal(averageFigures([]), null);
});

test("the rule labels a change from a rounded 5% in either direction", () => {
  assert.equal(cycleTrend(0.046), "longer");
  assert.equal(cycleTrend(0.044), "steady");
  assert.equal(cycleTrend(-0.044), "steady");
  assert.equal(cycleTrend(-0.046), "shorter");
  assert.equal(cycleTrend(null), null);
});

test("rows compare with the same segment a year earlier", () => {
  const { rows, industries } = build([
    record({ _id: "now", cycleDays: 72 }),
    record({ _id: "then", quarter: "2025-Q2", cycleDays: 60 }),
    record({ _id: "other", quarter: "2025-Q2", region: "nordics", cycleDays: 10 }),
  ]);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].trend, "longer");
  assert.equal(Math.round((rows[0].cycleChange ?? 0) * 100), 20);
  assert.equal(industries.length, 1);
});

test("an imported quarter stays hidden until the edition points to it", () => {
  const records = [
    record({ _id: "q2", cycleDays: 60 }),
    record({ _id: "q3", quarter: "2026-Q3", cycleDays: 80 }),
  ];
  const value = { industry: "fintech", metric: "cycleDays" };

  assert.equal(formatBenchmarkValue(build(records), value), "60 days");
  assert.equal(formatBenchmarkValue(build(records, "2026-Q3"), value), "80 days");
  assert.deepEqual(
    buildTrend(records, "2026-Q2").map(({ quarter }) => quarter),
    ["2026-Q2"],
  );
});

test("a trend point compares with calendar quarters, also past the cut", () => {
  const quarters = ["2025-Q2", "2025-Q4", "2026-Q1", "2026-Q2"];
  const records = quarters.map((quarter, index) =>
    record({ _id: quarter, quarter, cycleDays: 50 + index * 10 }),
  );
  const [first, , last] = buildTrend(records, "2026-Q2", 3);

  assert.equal(first.quarter, "2025-Q4");
  assert.equal(first.previous, null);
  assert.equal(last.previous?.cycleDays, 70);
  assert.equal(last.yearAgo?.cycleDays, 50);
  assert.equal(previousQuarter("2026-Q1"), "2025-Q4");
});

test("a record of an unknown industry is left out", () => {
  assert.equal(build([record({ industry: "gone" })]).rows.length, 0);
});

test("formatting", () => {
  assert.equal(yearEarlier("2026-Q2"), "2025-Q2");
  assert.equal(formatQuarter("2026-Q2"), "Q2 2026");
  assert.equal(
    formatBenchmarkValue(build([record({})]), { industry: "fintech", metric: "nope" }),
    null,
  );
  assert.equal(
    cycleCommentary(
      build([record({ cycleDays: 72 }), record({ quarter: "2025-Q2" })]).industries[0],
    ),
    "Fintech deals take 72 days to close, 20% longer than a year earlier.",
  );
});

test("trend differences carry a sign, a unit and a plain zero", () => {
  assert.equal(formatDaysDifference(4.6), "+5 days");
  assert.equal(formatDaysDifference(-1.2), "−1 day");
  assert.equal(formatDaysDifference(-0.3), "no change");
  assert.equal(formatPointsDifference(-0.44), "−0.4 pts");
  assert.equal(formatPointsDifference(0.02), "no change");
  assert.equal(formatShortQuarter("2026-Q2"), "Q2 ’26");
});
