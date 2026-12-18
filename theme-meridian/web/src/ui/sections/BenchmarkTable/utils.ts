import { BENCHMARK_REGIONS, COMPANY_SIZES } from "@/consts/benchmarks";
import { lossReasonLabel } from "@/lib/benchmarks/format";

import type { Filters, SortKey, SortState, TableRow } from "./types";

const orderOf = (options: readonly { value: string }[], value: string) =>
  options.findIndex((option) => option.value === value);

const sortValue = (row: TableRow, key: SortKey): string | number | null => {
  if (key === "companySize") return orderOf(COMPANY_SIZES, row.companySize);
  if (key === "region") return orderOf(BENCHMARK_REGIONS, row.region);
  if (key === "lossReason") return lossReasonLabel(row.lossReason);

  return row[key];
};

export const sortRows = (rows: TableRow[], { key, descending }: SortState): TableRow[] =>
  [...rows].sort((first, second) => {
    const left = sortValue(first, key);
    const right = sortValue(second, key);

    // A row without a value stays last in both directions.
    if (left === null || right === null) {
      return Number(left === null) - Number(right === null);
    }

    const order =
      typeof left === "string" && typeof right === "string"
        ? left.localeCompare(right)
        : Number(left) - Number(right);

    return (descending ? -order : order) || first.id.localeCompare(second.id);
  });

export const filterRows = (rows: TableRow[], filters: Filters): TableRow[] =>
  rows.filter(
    (row) =>
      (!filters.industry || row.industryId === filters.industry) &&
      (!filters.companySize || row.companySize === filters.companySize) &&
      (!filters.region || row.region === filters.region),
  );

export const onlyIndustries = (
  rows: TableRow[],
  industries: ({ _ref?: string | null } | null)[] | null | undefined,
): TableRow[] => {
  const ids = new Set((industries ?? []).map((industry) => industry?._ref));

  return ids.size ? rows.filter((row) => ids.has(row.industryId)) : rows;
};
