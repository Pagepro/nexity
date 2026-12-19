// Pure CSV parsing and checks for `import-benchmarks.mjs`. Fields hold no commas or quotes.

const COLUMNS = [
  "industry",
  "quarter",
  "companySize",
  "region",
  "winRate",
  "cycleDays",
  "dealValue",
  "stakeholders",
  "lossReason",
  "sampleSize",
];

export const parseBenchmarks = (
  csv,
  { industryIds, companySizes, regions, lossReasons, quarterPattern },
) => {
  const [header = "", ...lines] = csv.replace(/^﻿/, "").trim().split(/\r?\n/);
  const names = header.split(",").map((name) => name.trim());
  const missing = COLUMNS.filter((column) => !names.includes(column));
  if (missing.length) {
    return { records: [], errors: [`Missing column(s): ${missing.join(", ")}`] };
  }

  const errors = [];
  const firstLineOf = new Map();
  const records = lines.flatMap((line, index) => {
    const lineNumber = index + 2;
    const cells = line.split(",").map((cell) => cell.trim());
    const row = Object.fromEntries(
      names.map((name, column) => [name, cells[column] ?? ""]),
    );
    const problems = [];
    const check = (isValid, message) => {
      if (!isValid) problems.push(`Line ${lineNumber}: ${message}`);
    };
    const number = (name) => (row[name] === "" ? Number.NaN : Number(row[name]));
    const wholeNumber = (name) =>
      check(
        Number.isInteger(number(name)) && number(name) > 0,
        `${name} "${row[name]}" is not a whole number above 0`,
      );

    check(
      cells.length === names.length,
      `has ${cells.length} cells, not ${names.length}`,
    );
    check(industryIds.has(row.industry), `unknown industry "${row.industry}"`);
    check(
      quarterPattern.test(row.quarter),
      `quarter "${row.quarter}" is not like 2026-Q3`,
    );
    check(companySizes.includes(row.companySize), `unknown size "${row.companySize}"`);
    check(regions.includes(row.region), `unknown region "${row.region}"`);
    check(lossReasons.includes(row.lossReason), `unknown reason "${row.lossReason}"`);
    check(
      number("winRate") >= 0 && number("winRate") <= 100,
      `winRate "${row.winRate}" is not between 0 and 100`,
    );
    check(
      number("stakeholders") > 0 && Number.isFinite(number("stakeholders")),
      `stakeholders "${row.stakeholders}" is not above 0`,
    );
    wholeNumber("cycleDays");
    wholeNumber("dealValue");
    wholeNumber("sampleSize");

    // From the industry's document id, not its slug: an editor can change the slug, and the
    // next import must still land on the same records. No dots: a dot in an `_id` hides the
    // document from anyone not signed in.
    const industryId = industryIds.get(row.industry) ?? row.industry;
    const id = ["benchmark", row.quarter, industryId, row.companySize, row.region]
      .join("-")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-");
    check(
      !firstLineOf.has(id),
      `same segment and quarter as line ${firstLineOf.get(id)}`,
    );
    if (!firstLineOf.has(id)) firstLineOf.set(id, lineNumber);

    errors.push(...problems);
    if (problems.length) return [];

    return [
      {
        _id: id,
        _type: "benchmark",
        industries: [{ _type: "reference", _key: "industry", _ref: industryId }],
        quarter: row.quarter,
        companySize: row.companySize,
        region: row.region,
        winRate: number("winRate"),
        cycleDays: number("cycleDays"),
        dealValue: number("dealValue"),
        stakeholders: number("stakeholders"),
        lossReason: row.lossReason,
        sampleSize: number("sampleSize"),
      },
    ];
  });

  return { records, errors };
};

const FIGURES = [
  "quarter",
  "companySize",
  "region",
  "winRate",
  "cycleDays",
  "dealValue",
  "stakeholders",
  "lossReason",
  "sampleSize",
];

// The records that differ from what the dataset holds. Writing an unchanged record would still
// send a revalidation request for it. `existing` items are the stored records under their `_id`.
export const changedRecords = (existing, records) => {
  const stored = new Map(existing.map((record) => [record._id, record]));

  return records.filter((record) => {
    const current = stored.get(record._id);

    return (
      !current ||
      current.industry !== record.industries[0]._ref ||
      FIGURES.some((field) => current[field] !== record[field])
    );
  });
};

const segmentOf = ({ industry, quarter, companySize, region }) =>
  [industry, quarter, companySize, region].join("|");

// Records already in the dataset for a segment the file holds, under another `_id`: the ones an
// older import wrote from the industry's slug. `existing` items are
// `{ _id, industry, quarter, companySize, region }`, `industry` being the referenced id.
export const supersededIds = (existing, records) => {
  const idOf = new Map(
    records.map((record) => [
      segmentOf({ ...record, industry: record.industries[0]._ref }),
      record._id,
    ]),
  );

  return existing.flatMap((record) => {
    const id = idOf.get(segmentOf(record));

    return id && id !== record._id ? [record._id] : [];
  });
};
