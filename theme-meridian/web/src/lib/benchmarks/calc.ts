import type {
  BenchmarkFigures,
  BenchmarkIndustry,
  BenchmarkRecord,
  Benchmarks,
  CycleTrend,
  TrendPoint,
  TrendRecord,
} from "./types";

// The one editorial rule: a cycle at least this many percent longer or shorter than a year earlier
// changes the label. Compared after rounding, so the label always agrees with the percent shown.
export const CYCLE_CHANGE_THRESHOLD = 5;

export const yearEarlier = (quarter: string): string => {
  const [year, part] = quarter.split("-");

  return `${Number(year) - 1}-${part}`;
};

export const previousQuarter = (quarter: string): string => {
  const [year, part] = quarter.split("-");
  const number = Number(part.slice(1));

  return number > 1 ? `${year}-Q${number - 1}` : `${Number(year) - 1}-Q4`;
};

export const changeSince = (
  current: number,
  previous: number | null | undefined,
): number | null => (previous ? current / previous - 1 : null);

export const cycleTrend = (change: number | null): CycleTrend | null => {
  if (change === null) return null;
  const percent = Math.round(change * 100);
  if (percent >= CYCLE_CHANGE_THRESHOLD) return "longer";
  if (percent <= -CYCLE_CHANGE_THRESHOLD) return "shorter";

  return "steady";
};

const topLossReason = (records: TrendRecord[]): string => {
  const weights = new Map<string, number>();
  for (const { lossReason, sampleSize } of records) {
    weights.set(lossReason, (weights.get(lossReason) ?? 0) + sampleSize);
  }

  return [...weights].sort((first, second) => second[1] - first[1])[0]?.[0] ?? "";
};

// Weighted by the number of deals, so a thin segment doesn't move the industry average.
export const averageFigures = (records: TrendRecord[]): BenchmarkFigures | null => {
  const sampleSize = records.reduce((sum, record) => sum + record.sampleSize, 0);
  if (!sampleSize) return null;

  const average = (key: "winRate" | "cycleDays" | "dealValue" | "stakeholders") =>
    records.reduce((sum, record) => sum + record[key] * record.sampleSize, 0) /
    sampleSize;

  return {
    winRate: average("winRate"),
    cycleDays: average("cycleDays"),
    dealValue: average("dealValue"),
    stakeholders: average("stakeholders"),
    sampleSize,
    lossReason: topLossReason(records),
  };
};

const segmentKey = ({ industry, companySize, region }: BenchmarkRecord) =>
  [industry, companySize, region].join("|");

export const buildBenchmarks = ({
  quarter,
  note,
  industries,
  records,
}: {
  quarter: string;
  note: string | null;
  industries: BenchmarkIndustry[];
  records: BenchmarkRecord[];
}): Benchmarks => {
  const current = records.filter((record) => record.quarter === quarter);
  const previous = records.filter((record) => record.quarter === yearEarlier(quarter));
  const previousBySegment = new Map(
    previous.map((record) => [segmentKey(record), record.cycleDays]),
  );
  const industryById = new Map(industries.map((industry) => [industry._id, industry]));

  return {
    quarter,
    note,
    rows: current.flatMap((record) => {
      const industry = record.industry ? industryById.get(record.industry) : undefined;
      if (!industry) return [];

      const cycleChange = changeSince(
        record.cycleDays,
        previousBySegment.get(segmentKey(record)),
      );

      return [
        {
          id: record._id,
          industryId: industry._id,
          industry: industry.title,
          slug: industry.slug,
          companySize: record.companySize,
          region: record.region,
          winRate: record.winRate,
          cycleDays: record.cycleDays,
          dealValue: record.dealValue,
          stakeholders: record.stakeholders,
          sampleSize: record.sampleSize,
          lossReason: record.lossReason,
          cycleChange,
          trend: cycleTrend(cycleChange),
        },
      ];
    }),
    industries: industries.flatMap((industry) => {
      const ofIndustry = (record: BenchmarkRecord) => record.industry === industry._id;
      const figures = averageFigures(current.filter(ofIndustry));
      if (!figures) return [];

      const cycleChange = changeSince(
        figures.cycleDays,
        averageFigures(previous.filter(ofIndustry))?.cycleDays,
      );

      return [{ ...figures, industry, cycleChange, trend: cycleTrend(cycleChange) }];
    }),
  };
};

export const buildTrend = (
  records: TrendRecord[],
  activeQuarter: string,
  limit = 8,
): TrendPoint[] => {
  const byQuarter = new Map<string, BenchmarkFigures>();
  for (const quarter of new Set(records.map((record) => record.quarter))) {
    const figures =
      quarter <= activeQuarter &&
      averageFigures(records.filter((record) => record.quarter === quarter));
    if (figures) byQuarter.set(quarter, figures);
  }

  // Compared by calendar quarter and before the cut, so a gap or a quarter left off the chart
  // is never mistaken for the previous one.
  return [...byQuarter.keys()]
    .sort()
    .slice(-limit)
    .map((quarter) => ({
      quarter,
      ...(byQuarter.get(quarter) as BenchmarkFigures),
      previous: byQuarter.get(previousQuarter(quarter)) ?? null,
      yearAgo: byQuarter.get(yearEarlier(quarter)) ?? null,
    }));
};
