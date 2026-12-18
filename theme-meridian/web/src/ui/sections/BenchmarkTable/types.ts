import type { BenchmarkRow } from "@/lib/benchmarks/types";
import { ExtractSectionProps } from "@/types/sections";

export type BenchmarkTableProps = ExtractSectionProps<"benchmark-table">;

export type SortKey =
  | "industry"
  | "companySize"
  | "region"
  | "winRate"
  | "cycleDays"
  | "cycleChange"
  | "dealValue"
  | "stakeholders"
  | "lossReason"
  | "sampleSize";

export interface SortState {
  key: SortKey;
  descending: boolean;
}

export interface Filters {
  industry: string;
  companySize: string;
  region: string;
}

export type TableRow = BenchmarkRow;
