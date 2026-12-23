import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  BENCHMARK_REGIONS,
  COMPANY_SIZES,
  LOSS_REASONS,
  QUARTER_PATTERN,
} from "../../studio/src/consts/benchmarks.ts";

import { parseBenchmarks } from "./benchmarks-csv.mjs";

const read = (name) =>
  readFileSync(new URL(`../../seed/${name}`, import.meta.url), "utf8");

test("the seed CSV imports cleanly against the seed industries", () => {
  const documents = read("benchmarks-content.ndjson")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const industries = documents.filter(({ _type }) => _type === "industry");
  const { records, errors } = parseBenchmarks(read("benchmarks.csv"), {
    industryIds: new Map(industries.map((doc) => [doc.metadata.slug.current, doc._id])),
    companySizes: COMPANY_SIZES.map(({ value }) => value),
    regions: BENCHMARK_REGIONS.map(({ value }) => value),
    lossReasons: LOSS_REASONS.map(({ value }) => value),
    quarterPattern: QUARTER_PATTERN,
  });
  const edition = documents.find(({ _type }) => _type === "benchmark-edition");

  assert.deepEqual(errors, []);
  assert.equal(records.length, 1920);
  assert.ok(records.some(({ quarter }) => quarter === edition.activeQuarter));
});
