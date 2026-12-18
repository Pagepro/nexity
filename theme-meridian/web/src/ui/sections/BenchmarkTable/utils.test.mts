import assert from "node:assert/strict";
import test from "node:test";

import type { TableRow } from "./types.ts";
import { filterRows, onlyIndustries, sortRows } from "./utils.ts";

const row = (id: string, overrides: Partial<TableRow> = {}): TableRow => ({
  id,
  industryId: "fintech",
  industry: "Fintech",
  slug: "fintech",
  companySize: "1-50",
  region: "dach",
  winRate: 20,
  cycleDays: 60,
  dealValue: 40_000,
  stakeholders: 5,
  sampleSize: 100,
  lossReason: "price",
  cycleChange: 0,
  trend: "steady",
  ...overrides,
});

const ids = (rows: TableRow[]) => rows.map(({ id }) => id).join("");

test("numbers sort as numbers, sizes by size", () => {
  const rows = [
    row("a", { cycleDays: 100, companySize: "1000-plus" }),
    row("b", { cycleDays: 9, companySize: "201-1000" }),
    row("c", { cycleDays: 60, companySize: "51-200" }),
  ];

  assert.equal(ids(sortRows(rows, { key: "cycleDays", descending: false })), "bca");
  assert.equal(ids(sortRows(rows, { key: "cycleDays", descending: true })), "acb");
  assert.equal(ids(sortRows(rows, { key: "companySize", descending: false })), "cba");
});

test("a missing change stays last in both directions", () => {
  const rows = [
    row("a", { cycleChange: null }),
    row("b", { cycleChange: 0.2 }),
    row("c", { cycleChange: -0.2 }),
  ];

  assert.equal(ids(sortRows(rows, { key: "cycleChange", descending: false })), "cba");
  assert.equal(ids(sortRows(rows, { key: "cycleChange", descending: true })), "bca");
});

test("filters combine, and an empty industry list means all", () => {
  const rows = [
    row("a"),
    row("b", { region: "nordics" }),
    row("c", { industryId: "saas", region: "nordics" }),
  ];

  assert.equal(
    ids(filterRows(rows, { industry: "fintech", companySize: "", region: "nordics" })),
    "b",
  );
  assert.equal(ids(onlyIndustries(rows, null)), "abc");
  assert.equal(ids(onlyIndustries(rows, [{ _ref: "saas" }])), "c");
});
