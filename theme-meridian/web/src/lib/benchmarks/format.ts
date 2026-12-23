import {
  BENCHMARK_REGIONS,
  COMPANY_SIZES,
  LOSS_REASONS,
  type BenchmarkMetric,
} from "@/consts/benchmarks";

import type {
  BenchmarkFigures,
  Benchmarks,
  BenchmarkValueInput,
  CycleTrend,
  IndustryBenchmark,
} from "./types";

const labelIn =
  (options: readonly { title: string; value: string }[]) =>
  (value: string): string =>
    options.find((option) => option.value === value)?.title ?? value;

export const companySizeLabel = labelIn(COMPANY_SIZES);
export const regionLabel = labelIn(BENCHMARK_REGIONS);
export const lossReasonLabel = labelIn(LOSS_REASONS);

export const TREND_LABELS: Record<CycleTrend, string> = {
  longer: "Longer",
  shorter: "Shorter",
  steady: "Steady",
};

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const formatDays = (value: number) => `${integer.format(value)} days`;
export const formatPercent = (value: number) => `${integer.format(value)}%`;
// For trends, where whole percents hide the change from one quarter to the next.
export const formatPrecisePercent = (value: number) => `${value.toFixed(1)}%`;
export const formatMoney = (value: number) =>
  value >= 1000 ? `$${integer.format(value / 1000)}K` : `$${integer.format(value)}`;
export const formatStakeholders = (value: number) => value.toFixed(1);
export const formatCount = (value: number) => integer.format(value);

export const formatQuarter = (quarter: string) =>
  quarter.replace(/^(\d+)-(Q\d)$/, "$2 $1");
export const formatEdition = (quarter: string) => `${formatQuarter(quarter)} data`;

export const formatShortQuarter = (quarter: string) =>
  quarter.replace(/^\d\d(\d\d)-(Q\d)$/, "$2 ’$1");

const signed = (text: string, change: number) =>
  Number(text) === 0 ? "no change" : `${change > 0 ? "+" : "−"}${text}`;

export const formatDaysDifference = (change: number) => {
  const days = Math.abs(Math.round(change));
  const text = signed(String(days), change);

  return days === 0 ? text : `${text} ${days === 1 ? "day" : "days"}`;
};

export const formatPointsDifference = (change: number) => {
  const text = signed(Math.abs(change).toFixed(1), change);

  return text === "no change" ? text : `${text} pts`;
};

export const formatChange = (change: number) => {
  const percent = Math.round(change * 100);

  return `${percent > 0 ? "+" : ""}${percent}%`;
};

export const formatTrend = ({
  trend,
  cycleChange,
}: {
  trend: CycleTrend | null;
  cycleChange: number | null;
}) =>
  trend && cycleChange !== null
    ? `${TREND_LABELS[trend]} ${formatChange(cycleChange)}`
    : "";

const METRIC_FORMATTERS: Record<BenchmarkMetric, (figures: BenchmarkFigures) => string> =
  {
    cycleDays: ({ cycleDays }) => formatDays(cycleDays),
    winRate: ({ winRate }) => formatPercent(winRate),
    dealValue: ({ dealValue }) => formatMoney(dealValue),
    stakeholders: ({ stakeholders }) => formatStakeholders(stakeholders),
    sampleSize: ({ sampleSize }) => formatCount(sampleSize),
  };

/** `input` must be free of stega characters. */
export const formatBenchmarkValue = (
  benchmarks: Benchmarks | null | undefined,
  { industry, metric }: BenchmarkValueInput,
): string | null => {
  const figures = benchmarks?.industries.find((item) => item.industry._id === industry);
  const format = METRIC_FORMATTERS[metric as BenchmarkMetric];

  return figures && format ? format(figures) : null;
};

export const cycleCommentary = ({
  industry,
  cycleDays,
  cycleChange,
  trend,
}: IndustryBenchmark): string => {
  const subject = `${industry.title} deals take ${formatDays(cycleDays)} to close`;
  if (cycleChange === null || !trend) return `${subject}.`;

  const percent = `${Math.abs(Math.round(cycleChange * 100))}%`;
  if (trend === "longer") return `${subject}, ${percent} longer than a year earlier.`;
  if (trend === "shorter") return `${subject}, ${percent} shorter than a year earlier.`;

  return `${subject}, about the same as a year earlier.`;
};
