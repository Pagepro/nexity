import { ArrowRight } from "lucide-react";

import { formatDays, formatPercent } from "@/lib/benchmarks/format";
import type { IndustryBenchmark } from "@/lib/benchmarks/types";
import { BaseLink } from "@/ui/components/Link/BaseLink";

import { TrendBadge } from "./trend-badge";

export const IndustryCard = ({ benchmark }: { benchmark: IndustryBenchmark }) => (
  <BaseLink
    link={`/benchmarks/${benchmark.industry.slug}`}
    className="group card-frame flex h-full flex-col gap-8 rounded-lg border-4 border-background bg-card p-6 shadow-card transition-shadow hover:shadow-xl"
  >
    <div className="flex items-start justify-between gap-4">
      <h3 className="font-heading text-16 font-medium text-foreground">
        {benchmark.industry.title}
      </h3>
      <ArrowRight
        className="size-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </div>
    <div className="mt-auto flex flex-col gap-3">
      <p className="text-22 leading-none font-medium tracking-tight text-foreground tabular-nums">
        {formatDays(benchmark.cycleDays)}
      </p>
      <p className="text-14 text-muted-foreground">
        to close, {formatPercent(benchmark.winRate)} won
      </p>
      <div className="flex">
        <TrendBadge trend={benchmark.trend} change={benchmark.cycleChange} />
      </div>
    </div>
  </BaseLink>
);
