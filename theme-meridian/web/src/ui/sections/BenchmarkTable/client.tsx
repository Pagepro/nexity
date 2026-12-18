"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { BENCHMARK_REGIONS, COMPANY_SIZES } from "@/consts/benchmarks";
import {
  companySizeLabel,
  formatCount,
  formatDays,
  formatMoney,
  formatPercent,
  formatStakeholders,
  lossReasonLabel,
  regionLabel,
} from "@/lib/benchmarks/format";
import { FilterSelect } from "@/ui/benchmarks/filter-select";
import { TrendBadge } from "@/ui/benchmarks/trend-badge";

import { COLUMNS, DEFAULT_SORT, NO_FILTERS } from "./constants";
import type { Filters, SortKey, TableRow } from "./types";
import { filterRows, sortRows } from "./utils";

const renderCell = (row: TableRow, key: SortKey) => {
  switch (key) {
    case "industry":
      return (
        <Link
          href={`/benchmarks/${row.slug}`}
          prefetch={false}
          className="font-medium underline-offset-4 hover:underline"
        >
          {row.industry}
        </Link>
      );
    case "companySize":
      return companySizeLabel(row.companySize);
    case "region":
      return regionLabel(row.region);
    case "winRate":
      return formatPercent(row.winRate);
    case "cycleDays":
      return formatDays(row.cycleDays);
    case "cycleChange":
      return <TrendBadge trend={row.trend} change={row.cycleChange} />;
    case "dealValue":
      return formatMoney(row.dealValue);
    case "stakeholders":
      return formatStakeholders(row.stakeholders);
    case "lossReason":
      return lossReasonLabel(row.lossReason);
    case "sampleSize":
      return formatCount(row.sampleSize);
  }
};

const SortIcon = ({ active, descending }: { active: boolean; descending: boolean }) => {
  const Icon = active ? (descending ? ArrowDown : ArrowUp) : ChevronsUpDown;

  return <Icon className="size-3.5 shrink-0" aria-hidden />;
};

export const BenchmarkTableClient = ({
  rows,
  perPage,
  caption,
}: {
  rows: TableRow[];
  perPage: number;
  caption: string;
}) => {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [limit, setLimit] = useState(perPage);

  const industries = useMemo(
    () =>
      [...new Map(rows.map((row) => [row.industryId, row.industry]))]
        .map(([value, title]) => ({ value, title }))
        .sort((first, second) => first.title.localeCompare(second.title)),
    [rows],
  );
  const matching = useMemo(
    () => sortRows(filterRows(rows, filters), sort),
    [rows, filters, sort],
  );
  const visible = matching.slice(0, limit);

  const updateFilter = (key: keyof Filters) => (value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setLimit(perPage);
  };
  const toggleSort = (key: SortKey, numeric = false) => {
    setSort((current) => ({
      key,
      descending: current.key === key ? !current.descending : numeric,
    }));
  };

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:gap-8">
        {industries.length > 1 && (
          <FilterSelect
            label="Industry"
            allLabel="All industries"
            value={filters.industry}
            options={industries}
            onChange={updateFilter("industry")}
          />
        )}
        <FilterSelect
          label="Employees"
          allLabel="All sizes"
          value={filters.companySize}
          options={COMPANY_SIZES}
          onChange={updateFilter("companySize")}
        />
        <FilterSelect
          label="Region"
          allLabel="All regions"
          value={filters.region}
          options={BENCHMARK_REGIONS}
          onChange={updateFilter("region")}
        />
      </div>

      <div
        className="overflow-x-auto rounded-lg border border-border"
        role="region"
        aria-label={caption}
        // Keyboard users scroll the table with the arrow keys once it has focus.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <table className="w-full border-collapse text-14">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {COLUMNS.map(({ key, label, numeric }) => {
                const isActive = sort.key === key;

                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={
                      isActive
                        ? sort.descending
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                    className="border-b border-border p-0 text-12 font-medium whitespace-nowrap"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(key, numeric)}
                      className={clsx(
                        "flex w-full items-center gap-1 px-3 py-3 transition-colors hover:text-foreground",
                        numeric ? "justify-end" : "justify-start",
                        isActive ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {label}
                      <SortIcon active={isActive} descending={sort.descending} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-b-0">
                {COLUMNS.map(({ key, numeric }) => (
                  <td
                    key={key}
                    className={clsx(
                      "px-3 py-3 whitespace-nowrap text-foreground",
                      numeric && "text-right tabular-nums",
                    )}
                  >
                    {renderCell(row, key)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 text-14">
        <output className="text-muted-foreground">
          {matching.length
            ? `Showing ${visible.length} of ${matching.length} segments`
            : "No segments match these filters."}
        </output>
        {visible.length < matching.length && (
          <button
            type="button"
            onClick={() => setLimit((current) => current + perPage)}
            className="h-9 rounded-full border border-border px-4 font-medium text-foreground transition-colors hover:bg-muted"
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
};
