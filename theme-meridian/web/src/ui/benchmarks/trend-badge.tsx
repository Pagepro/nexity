import { Minus, TrendingDown, TrendingUp } from "lucide-react";

import { formatTrend } from "@/lib/benchmarks/format";
import type { CycleTrend } from "@/lib/benchmarks/types";

const ICONS = { longer: TrendingUp, shorter: TrendingDown, steady: Minus };

export const TrendBadge = ({
  trend,
  change,
}: {
  trend: CycleTrend | null;
  change: number | null;
}) => {
  if (!trend || change === null) return null;

  const Icon = ICONS[trend];

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-12 font-medium whitespace-nowrap text-foreground tabular-nums">
      <Icon className="size-3.5" aria-hidden />
      {formatTrend({ trend, cycleChange: change })}
    </span>
  );
};
