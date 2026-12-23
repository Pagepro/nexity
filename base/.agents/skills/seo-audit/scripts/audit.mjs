#!/usr/bin/env node
import { existsSync, realpathSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { address } from "./http.mjs";
import { assess } from "./assessment.mjs";
import { sources } from "./sources.mjs";
import { discover } from "./discover.mjs";
import { evaluate } from "./rules.mjs";
import { matchFields, reviewInput, validateReview } from "./editorial.mjs";
import { pageSignals } from "./onpage.mjs";
import { grouped, priorities, report } from "./report.mjs";

const help = `SEO audit · Node 20.12+ · read-only GET requests and local reports

node scripts/audit.mjs --site=https://example.com [options]
node scripts/audit.mjs --page=https://example.com/pricing [options]
node scripts/audit.mjs --complete=RUN_DIR --review=FILE

  --query="target query"           Optional editorial focus for one page
  --link-limit=10                  Max internal destination checks for one page (0–30)
  --complete=DIR --review=FILE     Add the agent's review to a saved page audit offline

  --environment=production|unknown   Default unknown. Only declare confirmed production.
  --preview=URL                    Compare a preview origin with the public site
  --key=/pricing                   Important path, repeatable
  --exclude=/thank-you             Expected noindex, repeatable (still checked)
  --profile=auto|public|nexity      Auto detects a project or published export
  --project=DIR                    Folder containing web/ and studio/
  --documents=FILE                 Published Sanity JSON or NDJSON
  --full-export                    Missing page sections mean zero (complete exports only)
  --offline                        Inspect the export without making requests
  --search=FILE                    Search Console JSON rows keyed by URL
  --rendered=FILE                  JSON map of URLs to saved rendered HTML
  --verify=FILE                    Compare to an earlier findings.json
  --max-pages=100                  Up to 2000 URLs, including failed pages
  --sample=5                       Preview, Markdown and share image samples
  --delay=200                      Minimum interval between requests in ms
  --timeout=10000                  Timeout per request in ms
  --local                          Only for a loopback test server
  --out=DIR                        Output parent, default .seo-audit/<host>
  --help                           Show this usage guide`;

const optionNames = [
  "site",
  "page",
  "query",
  "link-limit",
  "complete",
  "review",
  "environment",
  "preview",
  "project",
  "profile",
  "documents",
  "search",
  "rendered",
  "verify",
  "max-pages",
  "sample",
  "delay",
  "timeout",
  "out",
];

function number(value, fallback, min, max) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`Expected an integer between ${min} and ${max}`);
  return n;
}

function originOf(raw) {
  const url = address(raw);
  if (!url || new URL(url).origin + "/" !== url)
    throw new Error("Provide an HTTP(S) origin for a site, or use --page for one path.");
  return new URL(url).origin;
}

export async function audit(options) {
  if (!!options.site === !!options.page) throw new Error("Supply either --site or --page.");
  const target = address(options.page || options.site);
  if (!target) throw new Error("Use an absolute, public HTTP(S) URL without credentials or secret parameters.");
  const pageOnly = !!options.page;
  const origin = pageOnly ? new URL(target).origin : originOf(options.site);
  const local = !!options.local,
    offline = !!options.offline;
  const environment = options.environment || "unknown";
  if (!["production", "unknown"].includes(environment))
    throw new Error("Use --environment=production or unknown.");
  if (!["auto", "public", "nexity"].includes(options.profile || "auto")) throw new Error("Unknown profile");
  const preview = options.preview && originOf(options.preview);
  if (preview === origin) throw new Error("The preview must have a different origin.");
  if (offline && (!options.documents || preview || options.rendered))
    throw new Error("Use --offline with --documents and no preview or rendered HTML.");
  if ((!pageOnly || offline) && (options.query !== undefined || options["link-limit"] !== undefined))
    throw new Error("Use --query and --link-limit with a live --page audit.");
  if (options.query !== undefined && (!options.query.trim() || options.query.trim().length > 300))
    throw new Error("Supply a target query of 1–300 characters.");
  const inputs = sources(options, origin);
  if (offline && pageOnly && !inputs.docs.has(target)) throw new Error("No matching document for this path.");
  const paths = (list) =>
    (list || []).map((raw) => {
      const url = address(raw, origin);
      if (!url || new URL(url).origin !== origin)
        throw new Error("All priority and exclusion paths must belong to this origin.");
      return url;
    });
  const maxPages = number(options["max-pages"], offline ? 2000 : 100, 1, 2000);
  const config = {
    ...inputs,
    origin,
    target,
    pageOnly,
    environment,
    offline,
    preview,
    local,
    key: paths(options.key),
    exclude: paths(options.exclude),
    maxPages,
    linkLimit: number(options["link-limit"], 10, 0, 30),
    timeout: number(options.timeout, 10000, 50, 60000),
    delay: number(options.delay, 200, local ? 0 : 100, 10000),
    sample: number(options.sample, 5, 0, 50),
    maxRequests: Math.max(50, maxPages * 4 + 30),
  };
  if (options.verify) {
    const previous = JSON.parse(await readFile(options.verify, "utf8"));
    if (
      previous.format !== 1 ||
      previous.target !== target ||
      previous.offline !== offline ||
      previous.pageOnly !== pageOnly ||
      previous.nexity !== config.nexity ||
      previous.environment !== environment ||
      previous.preview?.origin !== preview ||
      !Array.isArray(previous.findings)
    ) {
      throw new Error("Use a baseline with the same target, profile, environment, preview and audit mode.");
    }
    config.previous = {
      ...previous,
      findings: [...previous.findings, ...(previous.changes || []).filter((item) => item.state === "unverified")],
    };
    if (pageOnly && options["link-limit"] === undefined)
      config.linkLimit = number(previous.linkLimit, config.linkLimit, 0, 30);
    if (!options.key) config.key = paths(previous.key);
    if (!options.exclude) config.exclude = paths(previous.exclude);
  }
  if (options.rendered) config.rendered = JSON.parse(await readFile(options.rendered, "utf8"));
  const date = new Date().toISOString();
  const data = await discover(config);
  const { pages, ...scope } = data;
  const result = evaluate(data, config);
  const limits = [];
  if (offline)
    limits.push("Model of the supplied published documents. No deployment, sitemap or index was fetched.");
  if (!offline && environment === "unknown")
    limits.push("Environment unconfirmed. Verify launch intent before removing restrictions.");
  if (!offline && !config.rendered) limits.push("HTTP responses only. JavaScript rendering was not inspected.");
  if (config.rendered) limits.push(`Rendered HTML compared on ${pages.filter((p) => p.rendered).length} URLs.`);
  if (config.nexity && !inputs.docs.size)
    limits.push("Nexity checks use the starter conventions. Published CMS fields were not supplied.");
  if (config.nexity && !offline)
    limits.push(
      `Sampled ${pages.filter((p) => p.markdown).length} Markdown pairs and ${new Set(pages.map((p) => p.image?.url).filter(Boolean)).size} same-origin social images. External resources were not fetched.`,
    );
  const inaccessible = pages.flatMap((p) => [...(p.markdown || []), p.image].filter((x) => x?.error));
  if (inaccessible.length)
    limits.push(inaccessible.length + " supplemental requests were inconclusive. See the page evidence.");
  if (scope.robots?.error) limits.push("Crawl stopped at robots.txt · " + scope.robots.error);
  if (scope.maps && !scope.maps.complete) {
    const { rejected } = scope.maps;
    const reason = rejected
      ? `${rejected} sitemap ${rejected === 1 ? "entry" : "entries"} skipped because the URL was missing, invalid or restricted.`
      : "Check skipped domains, XML, limits and response codes.";
    limits.push("Sitemap coverage incomplete. " + reason);
  }
  if (scope.coverage.skipped || scope.coverage.unavailable)
    limits.push("Some URLs were not assessed. See the evidence before drawing site-wide conclusions.");
  if (preview && (scope.preview.robots.error || pages.some((p) => p.preview && !p.preview.observed)))
    limits.push("Preview access incomplete. Confirm deployment policy before launch.");
  if (scope.robots?.final && new URL(scope.robots.final).origin !== origin)
    limits.push("robots.txt redirects off origin. Confirm the preferred public domain before retrying.");
  const routed = pages.filter((p) => p.doc);
  const candidates = routed.filter((p) => !p.doc.noindex && !p.doc.canonicalSet);
  const model = routed.length
    ? {
        documents: routed.length,
        expectedInSitemap: candidates.length,
        excerpt: candidates.filter((p) => p.doc.descriptionField === "excerpt").length,
        summary: candidates.filter((p) => p.doc.descriptionField === "summary").length,
        missingDescription: candidates.filter((p) => !p.doc.descriptionField).length,
      }
    : null;
  const run = {
    format: 1,
    date,
    model,
    origin,
    target,
    environment,
    pageOnly,
    offline,
    nexity: inputs.nexity,
    key: config.key,
    exclude: config.exclude,
    hadRendered: !!config.rendered,
    documentCount: inputs.docs.size,
    searchCount: inputs.search.size,
    since: config.previous?.date,
    limits,
    ...scope,
    ...result,
  };
  let input;
  if (pageOnly && !offline) {
    const page = pages[0];
    run.linkLimit = config.linkLimit;
    if (page?.observed) {
      run.signals = pageSignals(page, origin);
      if (run.nexity && page.doc && !page.doc.collisions.length)
        page.fieldMatches = matchFields(
          page,
          inputs.published.find((row) => row?._id === page.doc.id),
        );
      const query = options.query ?? config.previous?.review?.query ?? "";
      input = reviewInput(run, page, query);
      if (input) run.review = { fingerprint: input.fingerprint, query: input.query };
      else limits.push("No readable page text was available for an editorial assessment.");
    }
  }
  run.previousAssessment = config.previous?.assessment;
  run.assessment = assess(run, pages);
  const host = new URL(origin).host.replace(/[^a-z0-9.-]/gi, "_");
  const parent = resolve(options.out || join(".seo-audit", host));
  await mkdir(parent, { recursive: true, mode: 0o700 });
  const dir = await mkdtemp(join(parent, date.replace(/[:.]/g, "-") + "-"));
  await Promise.all([
    input && writeFile(join(dir, "review-input.json"), JSON.stringify(input, null, 2) + "\n"),
    writeFile(join(dir, "findings.json"), JSON.stringify(run, null, 2) + "\n"),
    writeFile(join(dir, "evidence.ndjson"), pages.map((p) => JSON.stringify(p)).join("\n") + "\n"),
    writeFile(join(dir, "report.html"), report(run, pages)),
  ]);
  return { dir, run, pages };
}

export async function completeReview(options) {
  if (
    !options.complete ||
    !options.review ||
    Object.keys(options).some((key) => !["complete", "review"].includes(key))
  )
    throw new Error("Use --complete=RUN_DIR with --review=FILE and no crawl options.");
  const dir = resolve(options.complete);
  const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
  const run = await readJson(join(dir, "findings.json"));
  if (run.format !== 1 || !run.pageOnly || run.offline || !run.review?.fingerprint)
    throw new Error("This run has no page text to review. Run --page first.");
  const page = await readJson(join(dir, "evidence.ndjson"));
  const input = reviewInput(run, page, run.review.query);
  if (!input || input.fingerprint !== run.review.fingerprint || (page.requested || page.url) !== run.target)
    throw new Error("Page evidence changed. Generate a fresh audit before reviewing.");
  run.editorial = validateReview(await readJson(options.review), input, run.findings);
  run.assessment = assess(run, [page]);
  const html = report(run, [page]);
  // Replace only complete files so the open report survives failed validation or a short write.
  const staging = await mkdtemp(join(dir, ".review-"));
  try {
    await writeFile(join(staging, "findings.json"), JSON.stringify(run, null, 2) + "\n", { mode: 0o600 });
    await writeFile(join(staging, "report.html"), html, { mode: 0o600 });
    for (const file of ["findings.json", "report.html"]) await rename(join(staging, file), join(dir, file));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  return { dir, run, pages: [page] };
}

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  try {
    const { values } = parseArgs({
      options: {
        ...Object.fromEntries(optionNames.map((key) => [key, { type: "string" }])),
        key: { type: "string", multiple: true },
        exclude: { type: "string", multiple: true },
        "full-export": { type: "boolean" },
        offline: { type: "boolean" },
        local: { type: "boolean" },
        help: { type: "boolean" },
      },
    });
    if (values.help) console.log(help);
    else {
      const completing = values.complete !== undefined || values.review !== undefined;
      const { dir, run } = await (completing ? completeReview(values) : audit(values));
      const groups = grouped(run.findings);
      console.log(
        JSON.stringify(
          {
            report: join(dir, "report.html"),
            reviewInput: run.review && !run.editorial ? join(dir, "review-input.json") : undefined,
            proposedEdits: run.editorial?.fixes.length,
            coverage: run.coverage,
            limits: run.limits,
            groups: groups.length,
            first: priorities(groups, run).map(({ label, urls }) => ({ issue: label, urls: urls ?? 1 })),
          },
          null,
          2,
        ),
      );
      if (!run.offline && !run.coverage.html) process.exitCode = 2;
    }
  } catch (error) {
    console.error(error instanceof SyntaxError ? "Invalid input JSON. Check your export format." : error.message);
    process.exitCode = 1;
  }
}
