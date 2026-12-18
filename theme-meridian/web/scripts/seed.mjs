// oxlint-disable no-console
// Imports the demo dataset (seed/meridian.tar.gz in the repo root) into the
// dataset this site reads, then the benchmark pages and the records of
// seed/benchmarks.csv. `--replace` overwrites documents with the same `_id`;
// documents under other ids stay.
//
// Usage (from repo root): pnpm seed [--dataset=develop]
//
// Env (web/.env.local, then web/.env): NEXT_PUBLIC_SANITY_PROJECT_ID,
// NEXT_PUBLIC_SANITY_DATASET. Auth: SANITY_API_WRITE_TOKEN (or SANITY_API_TOKEN; an
// Editor token), else your `sanity login` session. Revoke the token
// `sanity init --template` created once the content is in.

import { config as loadEnv } from "dotenv";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  BENCHMARK_REGIONS,
  COMPANY_SIZES,
  LOSS_REASONS,
  QUARTER_PATTERN,
} from "../../studio/src/consts/benchmarks.ts";

import { parseBenchmarks } from "./benchmarks-csv.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, "..");
const seedDir = path.resolve(webDir, "..", "seed");
const seedFile = path.join(seedDir, "meridian.tar.gz");
const benchmarksContentFile = path.join(seedDir, "benchmarks-content.ndjson");
const benchmarksCsvFile = path.join(seedDir, "benchmarks.csv");

// `.env.local` wins, as in Next; `sanity init --template` writes that one.
loadEnv({
  path: [path.join(webDir, ".env.local"), path.join(webDir, ".env")],
  quiet: true,
});

const datasetArg = process.argv.find((arg) => arg.startsWith("--dataset="));

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = datasetArg
  ? datasetArg.split("=")[1]
  : process.env.NEXT_PUBLIC_SANITY_DATASET;
const token = process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_TOKEN;

if (!existsSync(seedFile)) {
  console.error(
    "No seed archive at seed/meridian.tar.gz (repo root).\n" +
      "The Meridian demo dataset is not in this checkout yet. See seed/README.md for how it is made, " +
      "or create Site settings, the header, the footer and the / page in the Studio instead.",
  );
  process.exit(1);
}

if (!projectId || !dataset) {
  console.error(
    "Missing env. Need NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET in web/.env.local or web/.env",
  );
  process.exit(1);
}

if (!token) {
  console.log(
    "No SANITY_API_WRITE_TOKEN set, so the import uses your `sanity login` session.",
  );
}

const importFile = (file) =>
  new Promise((resolve) => {
    spawn(
      "sanity",
      [
        "dataset",
        "import",
        file,
        "--project-id",
        projectId,
        "--dataset",
        dataset,
        "--replace",
      ],
      {
        cwd: webDir,
        stdio: "inherit",
        // `sanity` resolves from web/node_modules/.bin when run outside a pnpm script.
        shell: process.platform === "win32",
        env: {
          ...process.env,
          PATH: [path.join(webDir, "node_modules", ".bin"), process.env.PATH].join(
            path.delimiter,
          ),
          // The CLI reads the import token from this variable (keeps it off argv).
          ...(token ? { SANITY_IMPORT_TOKEN: token } : {}),
        },
      },
    ).on("exit", (code) => resolve(code ?? 1));
  });

// The benchmark pages and the CSV's records as one NDJSON file, so they go in with the same
// CLI and login as the archive. Null when the starter was trimmed of its benchmarks.
const buildBenchmarksFile = (folder) => {
  if (!existsSync(benchmarksContentFile) || !existsSync(benchmarksCsvFile)) return null;

  const content = readFileSync(benchmarksContentFile, "utf8").trim();
  const industryIds = new Map(
    content
      .split("\n")
      .map((line) => JSON.parse(line))
      .filter((document) => document._type === "industry")
      .map((document) => [document.metadata.slug.current, document._id]),
  );
  const { records, errors } = parseBenchmarks(readFileSync(benchmarksCsvFile, "utf8"), {
    industryIds,
    companySizes: COMPANY_SIZES.map(({ value }) => value),
    regions: BENCHMARK_REGIONS.map(({ value }) => value),
    lossReasons: LOSS_REASONS.map(({ value }) => value),
    quarterPattern: QUARTER_PATTERN,
  });
  if (errors.length) {
    console.error(`seed/benchmarks.csv has ${errors.length} problem(s):\n${errors[0]}`);

    return null;
  }

  const file = path.join(folder, "benchmarks.ndjson");
  writeFileSync(
    file,
    [content, ...records.map((record) => JSON.stringify(record))].join("\n"),
  );

  return file;
};

console.log(`Importing seed/meridian.tar.gz into ${projectId}/${dataset} (--replace)…\n`);

let code = await importFile(seedFile);

if (code === 0) {
  const folder = mkdtempSync(path.join(os.tmpdir(), "meridian-seed-"));
  const benchmarksFile = buildBenchmarksFile(folder);
  if (benchmarksFile) {
    console.log("\nImporting the benchmark pages and records (--replace)…\n");
    code = await importFile(benchmarksFile);
  }
  rmSync(folder, { recursive: true, force: true });
}

if (code === 0) {
  console.log(
    "\nDone. Reload the site. Revoke SANITY_API_WRITE_TOKEN once you no longer seed content.",
  );
}
process.exit(code);
