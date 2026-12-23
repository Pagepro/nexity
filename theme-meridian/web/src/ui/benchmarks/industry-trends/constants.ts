import {
  formatDays,
  formatDaysDifference,
  formatPointsDifference,
  formatPrecisePercent,
} from "@/lib/benchmarks/format";

export interface TrendMetric {
  key: "cycleDays" | "winRate";
  title: string;
  format: (_value: number) => string;
  formatDifference: (_change: number) => string;
}

export const TREND_METRICS: TrendMetric[] = [
  {
    key: "cycleDays",
    title: "Sales cycle",
    format: formatDays,
    formatDifference: formatDaysDifference,
  },
  {
    key: "winRate",
    title: "Win rate",
    format: formatPrecisePercent,
    formatDifference: formatPointsDifference,
  },
];
