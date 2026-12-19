import type { Filters, SortKey, SortState } from "./types";

export const DEFAULT_PER_PAGE = 15;

export const DEFAULT_SORT: SortState = { key: "sampleSize", descending: true };

export const NO_FILTERS: Filters = { industry: "", companySize: "", region: "" };

export const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "industry", label: "Industry" },
  { key: "companySize", label: "Employees" },
  { key: "region", label: "Region" },
  { key: "winRate", label: "Win rate", numeric: true },
  { key: "cycleDays", label: "Sales cycle", numeric: true },
  { key: "cycleChange", label: "Cycle trend" },
  { key: "dealValue", label: "Avg. deal", numeric: true },
  { key: "stakeholders", label: "Buyers", numeric: true },
  { key: "lossReason", label: "Top loss reason" },
  { key: "sampleSize", label: "Deals", numeric: true },
];

export const EMPTY_MESSAGE = "No benchmark figures to show yet.";
