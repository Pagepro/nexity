// oxlint-disable no-console
// Checks a CSV of benchmark records and, with --write, publishes them. Nothing is written
// unless every row is valid. A record's `_id` comes from its industry document, segment and
// quarter, so importing a corrected file updates the same records instead of adding new ones.
// A record an older import wrote for the same segment under another `_id` is deleted, and a
// record that already holds the same figures is left alone.
//
// Usage (from web/): pnpm benchmarks:import [file.csv] [--dataset=name] [--write]
//
// The industry column holds an Industry's slug. The site shows a new quarter only after
// Benchmark edition points to it. New records do not refresh the site by themselves (see the
// webhook filter in sanity.blueprint.ts): publish Benchmark edition after adding records to a
// quarter the site already shows.
//
// Env (web/.env.local, then web/.env): NEXT_PUBLIC_SANITY_PROJECT_ID,
// NEXT_PUBLIC_SANITY_DATASET, SANITY_API_WRITE_TOKEN (an Editor token).

import { createClient } from "@sanity/client";
import { config as loadEnv } from "dotenv";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  BENCHMARK_REGIONS,
  COMPANY_SIZES,
  LOSS_REASONS,
  QUARTER_PATTERN,
} from "../../studio/src/consts/benchmarks.ts";

import { changedRecords, parseBenchmarks, supersededIds } from "./benchmarks-csv.mjs";

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

loadEnv({
  path: [path.join(webDir, ".env.local"), path.join(webDir, ".env")],
  quiet: true,
});

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
const source = file ? path.resolve(file) : path.resolve(webDir, "../seed/benchmarks.csv");
const shouldWrite = args.includes("--write");
const dataset =
  args.find((arg) => arg.startsWith("--dataset="))?.split("=")[1] ||
  process.env.NEXT_PUBLIC_SANITY_DATASET;
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const token = process.env.SANITY_API_WRITE_TOKEN;

const BATCH_SIZE = 200;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

if (!projectId || !dataset || !token) {
  fail(
    "Missing env. Need NEXT_PUBLIC_SANITY_PROJECT_ID, a dataset and SANITY_API_WRITE_TOKEN.",
  );
}

const client = createClient({
  projectId,
  dataset,
  token,
  apiVersion: "2026-01-01",
  useCdn: false,
  perspective: "published",
});

const industries = await client.fetch(
  `*[_type == "industry" && defined(metadata.slug.current)]{ _id, "slug": metadata.slug.current }`,
);
const { records, errors } = parseBenchmarks(readFileSync(source, "utf8"), {
  industryIds: new Map(industries.map(({ _id, slug }) => [slug, _id])),
  companySizes: COMPANY_SIZES.map(({ value }) => value),
  regions: BENCHMARK_REGIONS.map(({ value }) => value),
  lossReasons: LOSS_REASONS.map(({ value }) => value),
  quarterPattern: QUARTER_PATTERN,
});

if (errors.length) {
  fail(
    `${errors.length} problem(s), nothing written:\n${errors.slice(0, 20).join("\n")}${
      errors.length > 20 ? `\n… and ${errors.length - 20} more` : ""
    }`,
  );
}

const quarters = [...new Set(records.map(({ quarter }) => quarter))].sort();
console.log(
  `${records.length} valid records, ${quarters[0]} to ${quarters.at(-1)}, for ${projectId}/${dataset}.`,
);

const existing = await client.fetch(
  `*[_type == "benchmark" && quarter in $quarters]{
    _id, "industry": industries[0]._ref, quarter, companySize, region,
    winRate, cycleDays, dealValue, stakeholders, lossReason, sampleSize
  }`,
  { quarters },
);
const superseded = supersededIds(existing, records);
const changed = changedRecords(existing, records);
console.log(
  `${changed.length} new or changed, ${records.length - changed.length} already up to date.`,
);
if (superseded.length) {
  console.log(
    `${superseded.length} record(s) of the same segments under an older id will be deleted.`,
  );
}

if (!shouldWrite) {
  console.log("Dry run. Add --write to publish them.");
  process.exit(0);
}

for (let start = 0; start < changed.length; start += BATCH_SIZE) {
  const transaction = client.transaction();
  for (const record of changed.slice(start, start + BATCH_SIZE)) {
    transaction.createOrReplace(record);
  }
  // oxlint-disable-next-line no-await-in-loop -- one batch at a time keeps under the rate limit
  await transaction.commit({ visibility: "async" });
  console.log(
    `Published ${Math.min(start + BATCH_SIZE, changed.length)}/${changed.length}`,
  );
}

// After the new records are in, so a stopped run never leaves a segment without a record.
for (let start = 0; start < superseded.length; start += BATCH_SIZE) {
  const transaction = client.transaction();
  for (const id of superseded.slice(start, start + BATCH_SIZE)) transaction.delete(id);
  // oxlint-disable-next-line no-await-in-loop -- one batch at a time keeps under the rate limit
  await transaction.commit({ visibility: "async" });
}
if (superseded.length) console.log(`Deleted ${superseded.length} older record(s).`);
