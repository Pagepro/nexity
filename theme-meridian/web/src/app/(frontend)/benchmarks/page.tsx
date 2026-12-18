import { notFound } from "next/navigation";
import { cache } from "react";

import { formatEdition } from "@/lib/benchmarks/format";
import processMetadata from "@/lib/processMetadata";
import {
  benchmarksListingGraphDocument,
  buildRouteGraph,
} from "@/lib/schema-org/route-graph";
import { fetchSanity } from "@/sanity/lib/fetch";
import {
  BenchmarksListingPageQuery,
  getBenchmarks,
} from "@/sanity/lib/queries/benchmarks";
import { fetchGlobalSections } from "@/sanity/lib/queries/global-sections";
import { getSite, getSiteSchema } from "@/sanity/lib/queries/site";
import { SANITY_TAGS } from "@/sanity/lib/tags";
import type { BenchmarksListingPageQueryResult } from "@/types/sanity.types";
import { PageSections } from "@/types/sections";
import { IndustryCard } from "@/ui/benchmarks/industry-card";
import { StructuredData } from "@/ui/components/structured-data";
import RichText from "@/ui/RichText";
import Sections from "@/ui/sections";

const SLUG = "benchmarks";

const getPage = cache(async () =>
  fetchSanity<BenchmarksListingPageQueryResult>({
    query: BenchmarksListingPageQuery,
    params: { slug: SLUG },
    tags: [SANITY_TAGS["benchmarks-listing-page"]],
  }),
);

const BenchmarksPage = async () => {
  const page = await getPage();

  if (!page) notFound();

  const [benchmarks, globals, siteSchema] = await Promise.all([
    getBenchmarks(),
    fetchGlobalSections(SLUG),
    getSiteSchema(),
  ]);
  const sections = [
    ...globals.before,
    ...(page.sections ?? []),
    ...globals.after,
  ] as PageSections;
  const graph = buildRouteGraph({
    document: benchmarksListingGraphDocument(page, siteSchema),
    site: siteSchema,
    sections,
  });

  return (
    <>
      <StructuredData graph={graph} />
      <section className="section flex flex-col gap-8 py-8 md:gap-12 md:py-16">
        <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center text-balance">
          {benchmarks && <p className="pretitle">{formatEdition(benchmarks.quarter)}</p>}
          <h1 className="font-heading text-36 leading-tight font-medium tracking-tight text-foreground md:text-44">
            {page.title}
          </h1>
          {page.content && <RichText value={page.content} />}
        </div>

        {benchmarks && (
          <div>
            <h2 className="sr-only">Benchmarks by industry</h2>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {benchmarks.industries.map((benchmark) => (
                <li key={benchmark.industry._id}>
                  <IndustryCard benchmark={benchmark} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <Sections sections={sections} page={page} promotePageHeading={false} />
    </>
  );
};

export const generateMetadata = async () => {
  const [page, site] = await Promise.all([getPage(), getSite().catch(() => null)]);

  if (!page) return notFound();

  return processMetadata(page, site);
};

export default BenchmarksPage;
