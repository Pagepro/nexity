import { stegaClean } from "next-sanity";

import { formatBenchmarkValue } from "@/lib/benchmarks/format";
import { getBenchmarks } from "@/sanity/lib/queries/benchmarks";

interface BenchmarkValueProps {
  value: {
    industries?: { _ref?: string }[] | null;
    metric?: string | null;
  };
}

export const BenchmarkValue = async ({ value }: BenchmarkValueProps) => {
  const text = formatBenchmarkValue(await getBenchmarks(), {
    industry: value.industries?.[0]?._ref,
    metric: stegaClean(value.metric),
  });

  return text ? <span className="whitespace-nowrap tabular-nums">{text}</span> : null;
};
