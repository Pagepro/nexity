import clsx from "clsx";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import {
  cycleCommentary,
  formatDays,
  formatMoney,
  formatPercent,
  formatEdition,
  formatQuarter,
  formatStakeholders,
  lossReasonLabel,
} from "@/lib/benchmarks/format";
import { buildRevisionMeta } from "@/lib/document-revision";
import { IS_INDEXABLE } from "@/lib/env";
import { markdownPathFor } from "@/lib/markdown/negotiation";
import { toOgImage } from "@/lib/og-image";
import resolveUrl from "@/lib/resolveUrl";
import { buildRouteGraph, industryGraphDocument } from "@/lib/schema-org/route-graph";
import { buildRobotsAndAlternates } from "@/lib/seo-robots";
import { buildSeoDescription, buildSeoTitle, resolveSiteTitle } from "@/lib/seo-title";
import { client } from "@/sanity/lib/client";
import { fetchSanity } from "@/sanity/lib/fetch";
import {
  getBenchmarks,
  IndustryDetailQuery,
  IndustrySlugsQuery,
  loadIndustryRecords,
} from "@/sanity/lib/queries/benchmarks";
import { fetchGlobalSections } from "@/sanity/lib/queries/global-sections";
import { getSite, getSiteSchema } from "@/sanity/lib/queries/site";
import { SANITY_TAGS } from "@/sanity/lib/tags";
import type { IndustryDetailQueryResult } from "@/types/sanity.types";
import { IndustryTrends } from "@/ui/benchmarks/industry-trends/client-lazy";
import { TrendBadge } from "@/ui/benchmarks/trend-badge";
import { CopyMarkdownButton } from "@/ui/components/copy-markdown-button";
import { BaseLink } from "@/ui/components/Link/BaseLink";
import { StructuredData } from "@/ui/components/structured-data";
import RichText from "@/ui/RichText";
import Sections from "@/ui/sections";
import { BenchmarkTableClient } from "@/ui/sections/BenchmarkTable/client-lazy";

type Props = {
  params: Promise<{ slug: string }>;
};

const ROWS_SHOWN_FIRST = 10;

const getIndustry = cache(async (slug: string) =>
  fetchSanity<IndustryDetailQueryResult>({
    query: IndustryDetailQuery,
    params: { documentSlug: slug },
    tags: [SANITY_TAGS.industry],
  }),
);

const IndustryPage = async ({ params }: Props) => {
  const { slug } = await params;
  const industry = await getIndustry(slug);

  if (!industry) notFound();

  const [benchmarks, globals, siteSchema] = await Promise.all([
    getBenchmarks(),
    fetchGlobalSections(`benchmarks/${slug}`),
    getSiteSchema(),
  ]);
  const figures = benchmarks?.industries.find(
    (item) => item.industry._id === industry._id,
  );
  const records = benchmarks
    ? await loadIndustryRecords(industry._id, benchmarks.quarter)
    : [];
  const rows = benchmarks?.rows.filter((row) => row.industryId === industry._id) ?? [];
  const graph = buildRouteGraph({
    document: industryGraphDocument(industry, siteSchema),
    site: siteSchema,
    sections: [...globals.before, ...globals.after],
  });

  return (
    <>
      <StructuredData graph={graph} />
      {globals.before.length > 0 && (
        <Sections
          sections={globals.before}
          withDataFirstAttribute={false}
          promotePageHeading={false}
        />
      )}

      <article className="section flex flex-col gap-12 py-8 md:py-12">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-7 text-center">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-center gap-1.5 text-14 text-muted-foreground"
          >
            <BaseLink link="/" className="transition-colors hover:text-foreground">
              Home
            </BaseLink>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden />
            <BaseLink
              link="/benchmarks"
              className="transition-colors hover:text-foreground"
            >
              Benchmarks
            </BaseLink>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate text-foreground" aria-current="page">
              {industry.title}
            </span>
          </nav>

          {benchmarks && <p className="pretitle">{formatEdition(benchmarks.quarter)}</p>}
          <h1 className="font-heading text-36 leading-tight font-medium tracking-tight text-balance text-foreground md:text-44">
            {industry.title} sales benchmarks
          </h1>
          {industry.summary && (
            <p className="text-16 text-muted-foreground md:text-18">{industry.summary}</p>
          )}
          {figures && (
            <div className="flex flex-col items-center gap-3">
              <p className="text-16 text-foreground">{cycleCommentary(figures)}</p>
              <TrendBadge trend={figures.trend} change={figures.cycleChange} />
            </div>
          )}
          <CopyMarkdownButton markdownPath={markdownPathFor(`/benchmarks/${slug}`)} />
        </div>

        {figures && (
          <dl className="grid grid-cols-2 border-y border-border lg:grid-cols-5">
            {[
              { label: "Sales cycle", value: formatDays(figures.cycleDays) },
              { label: "Win rate", value: formatPercent(figures.winRate) },
              { label: "Average deal", value: formatMoney(figures.dealValue) },
              {
                label: "Decision makers",
                value: formatStakeholders(figures.stakeholders),
              },
              { label: "Top loss reason", value: lossReasonLabel(figures.lossReason) },
            ].map(({ label, value }, index) => (
              <div
                key={label}
                className={clsx(
                  "flex flex-col-reverse justify-end gap-2 border-border p-6 last:col-span-2 lg:last:col-span-1",
                  index % 2 === 1 && "border-l",
                  index > 1 && "border-t lg:border-t-0",
                  index > 0 && "lg:border-l",
                )}
              >
                <dt className="text-14 text-muted-foreground">{label}</dt>
                <dd className="text-24 leading-tight font-medium tracking-tight text-foreground tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {benchmarks && records.length > 0 && (
          <IndustryTrends
            key={`${slug}-${benchmarks.quarter}`}
            industry={industry.title ?? ""}
            records={records}
            activeQuarter={benchmarks.quarter}
          />
        )}

        {industry.body && (
          <div className="mx-auto w-full max-w-3xl">
            <RichText value={industry.body} />
          </div>
        )}

        {benchmarks && rows.length > 0 && (
          <div className="flex flex-col gap-6">
            <h2 className="font-heading text-30 leading-tight font-medium tracking-tight text-foreground md:text-36">
              By company size and region
            </h2>
            <BenchmarkTableClient
              key={benchmarks.quarter}
              rows={rows}
              perPage={ROWS_SHOWN_FIRST}
              caption={`${industry.title} sales benchmarks by segment, ${formatQuarter(benchmarks.quarter)}`}
            />
            {benchmarks.note && (
              <p className="text-14 text-muted-foreground">{benchmarks.note}</p>
            )}
          </div>
        )}

        <BaseLink
          link="/benchmarks"
          className="group inline-flex items-center gap-2 self-start text-foreground transition-opacity hover:opacity-70"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-foreground transition-all group-hover:-translate-x-0.5">
            <ArrowLeft className="h-3.5 w-3.5 text-background" aria-hidden />
          </span>
          <span className="text-14 font-bold">All industries</span>
        </BaseLink>
      </article>

      {globals.after.length > 0 && (
        <Sections
          sections={globals.after}
          withDataFirstAttribute={false}
          promotePageHeading={false}
        />
      )}
    </>
  );
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { slug } = await params;
  const [industry, site] = await Promise.all([
    getIndustry(slug),
    getSite().catch(() => null),
  ]);

  if (!industry) return { title: "Not Found" };

  const documentTitle = `${industry.title ?? "Industry"} sales benchmarks`;
  const description = buildSeoDescription({
    metadataDescription: industry.metadata?.description,
    excerpt: industry.summary,
    site,
  });
  const url = resolveUrl({
    _type: "industry",
    metadata: { slug: { _type: "slug", current: industry.slug ?? "" } },
  });

  return {
    title: buildSeoTitle({
      metadata: { seoTitle: industry.metadata?.seoTitle },
      documentTitle,
      site,
    }),
    description: description || undefined,
    openGraph: {
      type: "website",
      siteName: resolveSiteTitle(site),
      url,
      title: documentTitle,
      description,
      images: toOgImage(industry.metadata?.image),
    },
    ...buildRobotsAndAlternates(industry.metadata, url, { isIndexable: IS_INDEXABLE }),
    ...buildRevisionMeta(industry),
  };
};

export const generateStaticParams = async () => {
  const slugs = await client.fetch(IndustrySlugsQuery, {}, { perspective: "published" });

  return slugs
    .map(({ slug }) => slug)
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => ({ slug }));
};

export default IndustryPage;
