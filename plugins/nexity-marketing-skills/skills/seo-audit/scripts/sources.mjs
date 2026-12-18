import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { address } from "./http.mjs";

const details = new Map([
  ["post", "blog"],
  ["case-study", "case-studies"],
  ["podcast-episode", "podcast"],
]);
const listings = new Map([
  ["blog-listing-page", ["blog", "blogListingPage"]],
  ["case-studies-listing-page", ["case-studies", "caseStudiesListingPage"]],
  ["podcast-listing-page", ["podcast", "podcastListingPage"]],
]);

const trim = (value) => (typeof value === "string" ? value.trim() : "");

export function documentsFrom(records, origin, fullExport = false) {
  const docs = new Map();
  const published = records.filter((r) => r?._id && !/^(?:drafts|versions)\./.test(r._id));
  const site = published.find((r) => r._type === "site");
  const brand = trim(site?.seo?.title) || trim(site?.title);
  for (const {
    _type: type,
    _id: id,
    metadata: meta,
    title: name,
    excerpt,
    summary,
    sections,
    sectionCount,
  } of published) {
    const listing = listings.get(type);
    const prefix = details.get(type);
    if (!prefix && !listing && type !== "page") continue;
    if (listing && listing[1] !== id) continue;
    const slug = listing?.[0] ?? trim(meta?.slug?.current);
    if (!slug || slug === "404") continue;
    const url = address("/" + (prefix ? prefix + "/" : "") + (slug === "/" ? "" : slug), origin);
    if (!url || new URL(url).origin !== origin) continue;
    const descriptions = [
      ["metadata.description", trim(meta?.description)],
      ["excerpt", prefix && type !== "podcast-episode" && trim(excerpt)],
      ["summary", type === "podcast-episode" && trim(summary)],
      ["site.seo.description", trim(site?.seo?.description)],
    ];
    const [descriptionField, description] = descriptions.find(([, value]) => value) ?? [null, ""];
    const title = trim(meta?.seoTitle) || trim(meta?.title) || trim(name);
    const display =
      brand && !new RegExp("(^|\\W)" + brand.replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&") + "(\\W|$)").test(title)
        ? [title, brand].filter(Boolean).join(" | ")
        : title;
    const route = prefix ? prefix + "/[slug]" : (listing?.[0] ?? "[[...slug]]");
    if (docs.has(url)) {
      docs.get(url).collisions.push(id);
      continue;
    }
    docs.set(url, {
      type,
      id,
      collisions: [],
      sectionCount:
        type !== "page"
          ? null
          : Number.isInteger(sectionCount)
            ? sectionCount
            : Array.isArray(sections)
              ? sections.length
              : fullExport
                ? 0
                : null,
      title: display,
      brand,
      description,
      descriptionField,
      noindex: meta?.noIndex === true,
      nofollow: meta?.noFollow === true,
      canonical: address(meta?.canonical),
      canonicalSet: meta?.canonical != null,
      route: "web/src/app/(frontend)/" + route + "/page.tsx",
    });
  }
  return docs;
}

function readRows(file) {
  const raw = readFileSync(file, "utf8")
    .replace(/^\uFEFF/, "")
    .trim();
  if (/\.(ndjson|jsonl)$/i.test(file))
    return raw
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  const data = JSON.parse(raw);
  const rows = data.result ?? data.rows ?? data;
  if (!Array.isArray(rows)) throw new Error("Expected an array, a GROQ result or Search Console rows");
  return rows;
}

export function searchFrom(rows, origin) {
  const search = new Map();
  for (const row of rows) {
    const url = address(row.url ?? row.page ?? row.keys?.[0]);
    if (!url || new URL(url).origin !== origin) continue;
    const state = row.inspectionResult?.indexStatusResult ?? row.indexStatusResult;
    const previous = search.get(url) || { clicks: 0, impressions: 0, queries: [] };
    const number = (value) => (Number.isFinite(+value) && +value > 0 ? +value : 0);
    previous.clicks += number(row.clicks);
    previous.impressions += number(row.impressions);
    const query = trim(row.query ?? row.keys?.[1]);
    if (query && previous.queries.length < 25) previous.queries.push(query);
    if (state)
      previous.inspection = {
        lastCrawlTime: state.lastCrawlTime,
        verdict: state.verdict,
        googleCanonical: address(state.googleCanonical),
        coverage: state.coverageState,
      };
    search.set(url, previous);
  }
  return search;
}

export function sources(options, origin) {
  const project = options.project || process.cwd();
  const projectDetected = ["web/src/lib/seo-robots.ts", "studio/src/sanity/lib/seo-title.ts"].every((file) =>
    existsSync(join(project, file)),
  );
  if (options["full-export"] && !options.documents) throw new Error("--full-export requires --documents.");
  const rows = options.documents ? readRows(options.documents) : [];
  const docs = documentsFrom(rows, origin, options["full-export"]);
  const search = searchFrom(options.search ? readRows(options.search) : [], origin);
  if (options.documents && !docs.size)
    throw new Error("No published routed documents found. Check the input and slug fields.");
  if (options.search && !search.size) throw new Error("No Search Console URLs matched the chosen origin.");
  if (options.project && !projectDetected)
    throw new Error("Point --project at the folder containing web/ and studio/.");
  return {
    docs,
    published: options.page && !options.offline ? rows : [],
    search,
    projectDetected,
    nexity: options.profile === "nexity" || (options.profile !== "public" && (projectDetected || docs.size > 0)),
  };
}
