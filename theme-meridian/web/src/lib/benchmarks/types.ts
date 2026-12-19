export interface BenchmarkRecord {
  _id: string;
  industry: string | null;
  quarter: string;
  companySize: string;
  region: string;
  winRate: number;
  cycleDays: number;
  dealValue: number;
  stakeholders: number;
  lossReason: string;
  sampleSize: number;
}

/** What a trend needs from a record of one industry: the page sends these to the browser. */
export type TrendRecord = Omit<BenchmarkRecord, "_id" | "industry">;

export interface BenchmarkFigures {
  winRate: number;
  cycleDays: number;
  dealValue: number;
  stakeholders: number;
  sampleSize: number;
  lossReason: string;
}

export interface BenchmarkIndustry {
  _id: string;
  title: string;
  slug: string;
  summary: string | null;
}

export type CycleTrend = "longer" | "shorter" | "steady";

export interface BenchmarkRow extends BenchmarkFigures {
  id: string;
  industryId: string;
  industry: string;
  slug: string;
  companySize: string;
  region: string;
  /** Change against the same quarter a year earlier, 0.12 = 12% longer. */
  cycleChange: number | null;
  trend: CycleTrend | null;
}

export interface IndustryBenchmark extends BenchmarkFigures {
  industry: BenchmarkIndustry;
  cycleChange: number | null;
  trend: CycleTrend | null;
}

export interface Benchmarks {
  quarter: string;
  note: string | null;
  rows: BenchmarkRow[];
  industries: IndustryBenchmark[];
}

export type TrendPoint = {
  quarter: string;
  /** The calendar quarter before this one, null when it has no records. */
  previous: BenchmarkFigures | null;
  yearAgo: BenchmarkFigures | null;
} & BenchmarkFigures;

export interface BenchmarkValueInput {
  industry?: string | null;
  metric?: string | null;
}
