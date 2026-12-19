import { defineQuery } from "groq";
import { stegaClean } from "next-sanity";
import { cache } from "react";

import { buildBenchmarks, yearEarlier } from "@/lib/benchmarks/calc";
import type { BenchmarkRecord, TrendRecord } from "@/lib/benchmarks/types";
import { fetchSanity } from "@/sanity/lib/fetch";
import { METADATA_FRAGMENT } from "@/sanity/lib/fragments/metadata";
import { STRUCTURED_DATA_FRAGMENT } from "@/sanity/lib/fragments/structured-data";
import { RICHTEXT_QUERY, SECTIONS_QUERY } from "@/sanity/lib/queries";
import { SANITY_TAGS } from "@/sanity/lib/tags";
import type {
  BenchmarkEditionQueryResult,
  BenchmarkRecordsQueryResult,
  IndustryBenchmarkRecordsQueryResult,
} from "@/types/sanity.types";

// A missed webhook must not leave old figures up for the 30 days other content gets.
const BENCHMARKS_REVALIDATE = 3600 * 24;

// The Sanity CDN can return the old quarter for 10+ seconds after a publish, and a page rebuilt
// in that window would keep it for a day. These few cached reads go to the API instead.
const BENCHMARK_READ = {
  tags: [SANITY_TAGS.benchmark, SANITY_TAGS.industry],
  next: { revalidate: BENCHMARKS_REVALIDATE },
  useCdn: false,
};

// The metadata title is optional. An industry without one still has a page and records, so it
// goes by its slug instead of dropping out of the figures.
const INDUSTRY_TITLE = `coalesce(metadata.title, metadata.slug.current)`;

const RECORD_PROJECTION = `
  _id,
  "industry": industries[0]._ref,
  quarter,
  companySize,
  region,
  winRate,
  cycleDays,
  dealValue,
  stakeholders,
  lossReason,
  sampleSize
`;

export const BenchmarkEditionQuery = defineQuery(`{
  "edition": *[_type == 'benchmark-edition' && _id == 'benchmarkEdition'][0]{ activeQuarter, note },
  "industries": *[_type == 'industry' && defined(metadata.slug.current)]
    | order(${INDUSTRY_TITLE} asc){
      _id,
      "title": ${INDUSTRY_TITLE},
      "slug": metadata.slug.current,
      summary
    }
}`);

export const BenchmarkRecordsQuery = defineQuery(`
  *[_type == 'benchmark' && quarter in $quarters]{ ${RECORD_PROJECTION} }
`);

export const IndustryBenchmarkRecordsQuery = defineQuery(`
  *[_type == 'benchmark' && industries[0]._ref == $industryId && quarter <= $activeQuarter]{ ${RECORD_PROJECTION} }
`);

export const BenchmarksListingPageQuery = defineQuery(`
  *[_type == 'benchmarks-listing-page' && _id == 'benchmarksListingPage'][0]{
    ...,
    content[] {
      ${RICHTEXT_QUERY}
    },
    'sections': sections[]{ ${SECTIONS_QUERY} },
    metadata {
      ${METADATA_FRAGMENT}
    },
    ${STRUCTURED_DATA_FRAGMENT},
  }
`);

export const IndustryDetailQuery = defineQuery(`
  *[_type == 'industry' && metadata.slug.current == $documentSlug][0]{
    _id,
    "title": ${INDUSTRY_TITLE},
    "slug": metadata.slug.current,
    summary,
    body[] {
      ${RICHTEXT_QUERY}
    },
    metadata {
      ${METADATA_FRAGMENT}
    },
    ${STRUCTURED_DATA_FRAGMENT},
  }
`);

export const IndustrySlugsQuery = defineQuery(`
  *[_type == 'industry' && defined(metadata.slug.current)]{
    "slug": metadata.slug.current
  }
`);

type Fetcher = typeof fetchSanity;

const cleanRecords = (
  records: BenchmarkRecordsQueryResult | IndustryBenchmarkRecordsQueryResult,
): BenchmarkRecord[] => stegaClean(records);

// Every place that shows a figure reads it here, inside its own render, so only the pages that
// use benchmarks carry the `benchmark` tag and get purged when a record or the edition changes.
export const loadBenchmarks = async (fetcher: Fetcher = fetchSanity) => {
  const { edition, industries } = await fetcher<BenchmarkEditionQueryResult>({
    query: BenchmarkEditionQuery,
    ...BENCHMARK_READ,
  });
  const quarter = stegaClean(edition?.activeQuarter);
  if (!quarter) return null;

  const records = await fetcher<BenchmarkRecordsQueryResult>({
    query: BenchmarkRecordsQuery,
    params: { quarters: [quarter, yearEarlier(quarter)] },
    ...BENCHMARK_READ,
  });

  return buildBenchmarks({
    quarter,
    note: edition?.note ?? null,
    industries: industries.flatMap(({ _id, title, slug, summary }) =>
      title && slug
        ? [{ _id, title: stegaClean(title), slug: stegaClean(slug), summary }]
        : [],
    ),
    records: cleanRecords(records),
  });
};

// `cache`: a page with a table and several inline figures still makes one read.
export const getBenchmarks = cache(async () => loadBenchmarks());

/** One industry's records up to the active quarter, so a later quarter never reaches the page. */
export const loadIndustryRecords = async (
  industryId: string,
  activeQuarter: string,
  fetcher: Fetcher = fetchSanity,
): Promise<TrendRecord[]> => {
  const records = await fetcher<IndustryBenchmarkRecordsQueryResult>({
    query: IndustryBenchmarkRecordsQuery,
    params: { industryId, activeQuarter },
    ...BENCHMARK_READ,
  });

  return cleanRecords(records).map(
    ({ _id: _unusedId, industry: _unusedIndustry, ...record }) => record,
  );
};
