import {
  formatCount,
  formatDays,
  formatMoney,
  formatPercent,
  formatQuarter,
  formatStakeholders,
  formatTrend,
} from "@/lib/benchmarks/format";
import type { Benchmarks, IndustryBenchmark } from "@/lib/benchmarks/types";

import type { BenchmarkIndustryCard, BenchmarksOutput } from "./types";

const BENCHMARKS_PATH = "/benchmarks";

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");

const findIndustry = (
  industries: IndustryBenchmark[],
  requested?: string,
): IndustryBenchmark | undefined => {
  const needle = normalise(requested ?? "");
  if (!needle) return undefined;

  return industries.find(({ industry }) =>
    [industry.title, industry.slug]
      .map(normalise)
      .some((name) => name && (name.includes(needle) || needle.includes(name))),
  );
};

const toCard = (item: IndustryBenchmark): BenchmarkIndustryCard => ({
  name: item.industry.title,
  path: `${BENCHMARKS_PATH}/${item.industry.slug}`,
  cycle: formatDays(item.cycleDays),
  cycleDays: item.cycleDays,
  winRate: formatPercent(item.winRate),
  dealValue: formatMoney(item.dealValue),
  stakeholders: formatStakeholders(item.stakeholders),
  deals: formatCount(item.sampleSize),
  trend: formatTrend(item),
});

/** The figures the benchmark pages show, for one industry when the visitor named one. */
export const toBenchmarksOutput = (
  benchmarks: Benchmarks | null,
  requestedIndustry?: string,
): BenchmarksOutput => {
  const industries = benchmarks?.industries ?? [];
  const focused = findIndustry(industries, requestedIndustry);

  return {
    sourcePath: focused ? `${BENCHMARKS_PATH}/${focused.industry.slug}` : BENCHMARKS_PATH,
    edition: benchmarks ? formatQuarter(benchmarks.quarter) : "",
    industry: focused ? toCard(focused) : null,
    industries: industries
      .toSorted((first, second) => second.cycleDays - first.cycleDays)
      .map(toCard),
  };
};
