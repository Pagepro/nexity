import assert from "node:assert/strict";
import test from "node:test";

import { parseBenchmarks } from "./benchmarks-csv.mjs";

const HEADER =
  "industry,quarter,companySize,region,winRate,cycleDays,dealValue,stakeholders,lossReason,sampleSize";
const VALID = "fintech,2026-Q3,1-50,dach,22.5,64,48000,5.2,price,40";

const parse = (...lines) =>
  parseBenchmarks([HEADER, ...lines].join("\n"), {
    industryIds: new Map([["fintech", "industry-fintech"]]),
    companySizes: ["1-50"],
    regions: ["dach"],
    lossReasons: ["price"],
    quarterPattern: /^\d{4}-Q[1-4]$/,
  });

test("a valid row becomes a record with a stable id", () => {
  const { records, errors } = parse(VALID);

  assert.deepEqual(errors, []);
  assert.equal(records[0]._id, "benchmark-2026-q3-fintech-1-50-dach");
  assert.equal(records[0].industries[0]._ref, "industry-fintech");
  assert.equal(records[0].winRate, 22.5);
});

test("each bad value is reported with its line", () => {
  const { errors } = parse(VALID, "retail,2026-Q5,1-50,dach,120,,48000,5.2,price,40");

  assert.equal(errors.length, 4);
  assert.ok(errors.every((error) => error.startsWith("Line 3:")));
});

test("a repeated segment is an error", () => {
  assert.deepEqual(parse(VALID, VALID).errors, [
    "Line 3: same segment and quarter as line 2",
  ]);
});

test("a missing column stops the import", () => {
  const { errors } = parseBenchmarks("industry,quarter\nfintech,2026-Q3", {});

  assert.match(errors[0], /^Missing column/);
});
