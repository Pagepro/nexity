"use client";

import { useMemo, useState } from "react";

import { BENCHMARK_REGIONS, COMPANY_SIZES } from "@/consts/benchmarks";
import { buildTrend } from "@/lib/benchmarks/calc";
import {
  companySizeLabel,
  formatCount,
  formatQuarter,
  regionLabel,
} from "@/lib/benchmarks/format";
import type { TrendRecord } from "@/lib/benchmarks/types";

import { FilterSelect } from "../filter-select";

import { TREND_METRICS } from "./constants";
import { TrendChart } from "./trend-chart";

export const IndustryTrends = ({
  industry,
  records,
  activeQuarter,
}: {
  industry: string;
  records: TrendRecord[];
  activeQuarter: string;
}) => {
  const [companySize, setCompanySize] = useState("");
  const [region, setRegion] = useState("");
  // Shared by the charts, so pointing at a quarter in one reads it in both.
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const overall = useMemo(
    () => buildTrend(records, activeQuarter),
    [records, activeQuarter],
  );
  const segment = useMemo(
    () =>
      buildTrend(
        records.filter(
          (record) =>
            (!companySize || record.companySize === companySize) &&
            (!region || record.region === region),
        ),
        activeQuarter,
      ),
    [records, activeQuarter, companySize, region],
  );

  if (overall.length < 2) return null;

  const isFiltered = Boolean(companySize || region);
  const segmentLabel = isFiltered
    ? [
        companySize && `${companySizeLabel(companySize)} employees`,
        region && regionLabel(region),
      ]
        .filter(Boolean)
        .join(", ")
    : `All ${industry}`;

  const selectSegment = (select: (_value: string) => void) => (value: string) => {
    select(value);
    setActiveIndex(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:gap-8">
        <FilterSelect
          label="Employees"
          allLabel="All sizes"
          value={companySize}
          options={COMPANY_SIZES}
          onChange={selectSegment(setCompanySize)}
        />
        <FilterSelect
          label="Region"
          allLabel="All regions"
          value={region}
          options={BENCHMARK_REGIONS}
          onChange={selectSegment(setRegion)}
        />
      </div>

      {segment.length < 2 ? (
        <output className="text-14 text-muted-foreground">
          Not enough quarters for this segment.
        </output>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {TREND_METRICS.map((metric) => (
              <TrendChart
                key={metric.key}
                metric={metric}
                points={segment}
                baseline={isFiltered ? overall : null}
                label={segmentLabel}
                baselineLabel={`All ${industry}`}
                activeIndex={activeIndex}
                onActiveIndexChange={setActiveIndex}
              />
            ))}
          </div>

          <details className="text-14">
            <summary className="cursor-pointer text-muted-foreground transition-colors hover:text-foreground">
              Show as table
            </summary>
            <div className="mt-4 overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse">
                <caption className="sr-only">{`${segmentLabel} by quarter`}</caption>
                <thead>
                  <tr className="text-12 text-muted-foreground">
                    <th scope="col" className="px-3 py-3 text-left font-medium">
                      Quarter
                    </th>
                    {TREND_METRICS.map(({ key, title }) => (
                      <th
                        key={key}
                        scope="col"
                        className="px-3 py-3 text-right font-medium"
                      >
                        {title}
                      </th>
                    ))}
                    <th scope="col" className="px-3 py-3 text-right font-medium">
                      Deals
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {segment.map((point) => (
                    <tr key={point.quarter} className="border-t border-border">
                      <th scope="row" className="px-3 py-3 text-left font-normal">
                        {formatQuarter(point.quarter)}
                      </th>
                      {TREND_METRICS.map(({ key, format }) => (
                        <td key={key} className="px-3 py-3 text-right">
                          {format(point[key])}
                        </td>
                      ))}
                      <td className="px-3 py-3 text-right">
                        {formatCount(point.sampleSize)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </div>
  );
};
