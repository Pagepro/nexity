import assert from "node:assert/strict";
import test from "node:test";

import { changedRecords, parseBenchmarks, supersededIds } from "./benchmarks-csv.mjs";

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
  assert.equal(records[0]._id, "benchmark-2026-q3-industry-fintech-1-50-dach");
  assert.equal(records[0].industries[0]._ref, "industry-fintech");
  assert.equal(records[0].winRate, 22.5);
});

test("a renamed slug keeps the record's id, and the slug-based record is replaced", () => {
  const options = {
    companySizes: ["1-50"],
    regions: ["dach"],
    lossReasons: ["price"],
    quarterPattern: /^\d{4}-Q[1-4]$/,
  };
  const { records } = parseBenchmarks(
    [HEADER, VALID.replace("fintech", "fin")].join("\n"),
    {
      ...options,
      industryIds: new Map([["fin", "industry-fintech"]]),
    },
  );
  const segment = {
    industry: "industry-fintech",
    quarter: "2026-Q3",
    companySize: "1-50",
    region: "dach",
  };

  assert.equal(records[0]._id, parse(VALID).records[0]._id);
  assert.deepEqual(
    supersededIds(
      [
        { ...segment, _id: "benchmark-2026-q3-fintech-1-50-dach" },
        { ...segment, _id: records[0]._id },
        { ...segment, _id: "benchmark-2026-q3-fintech-1-50-nordics", region: "nordics" },
      ],
      records,
    ),
    ["benchmark-2026-q3-fintech-1-50-dach"],
  );
});

test("only new and changed records are written", () => {
  const { records } = parse(VALID, VALID.replace("2026-Q3", "2026-Q2"));
  const [q3, q2] = records;
  const stored = ({ industries, ...record }) => ({
    ...record,
    industry: industries[0]._ref,
  });

  assert.deepEqual(changedRecords([stored(q3), stored(q2)], records), []);
  assert.deepEqual(changedRecords([stored(q3)], records), [q2]);
  assert.deepEqual(
    changedRecords([stored(q3), { ...stored(q2), winRate: 30 }], records),
    [q2],
  );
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
