import clsx from "clsx";
import { useEffect, useRef, useState } from "react";

import { yearEarlier } from "@/lib/benchmarks/calc";
import { formatCount, formatQuarter, formatShortQuarter } from "@/lib/benchmarks/format";
import type { TrendPoint } from "@/lib/benchmarks/types";

import type { TrendMetric } from "./constants";
import { CHART_HEIGHT, CHART_PADDING, createScale, nextIndex } from "./scale";

const INITIAL_WIDTH = 560;

const LineKey = ({ dashed = false }: { dashed?: boolean }) => (
  <span
    className={clsx(
      "inline-block w-4 shrink-0 border-t-2",
      dashed ? "border-dashed border-muted-foreground" : "border-foreground",
    )}
    aria-hidden
  />
);

export const TrendChart = ({
  metric: { key, title, format, formatDifference },
  points,
  baseline,
  label,
  baselineLabel,
  activeIndex,
  onActiveIndexChange,
}: {
  metric: TrendMetric;
  points: TrendPoint[];
  baseline: TrendPoint[] | null;
  label: string;
  baselineLabel: string;
  activeIndex: number | null;
  onActiveIndexChange: (_index: number | null) => void;
}) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(INITIAL_WIDTH);

  // Drawn at its real width, so the text keeps its size on a phone.
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;

    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(plot);

    return () => observer.disconnect();
  }, []);

  const baselineByQuarter = new Map(
    baseline?.map((point) => [point.quarter, point[key]]),
  );
  const scale = createScale(width, points.length, [
    ...points.map((point) => point[key]),
    ...baselineByQuarter.values(),
  ]);
  const last = points.length - 1;
  const shown = activeIndex ?? last;
  const active = points[shown];
  const previous = points[shown - 1];
  const yearAgo = points.find((point) => point.quarter === yearEarlier(active.quarter));
  const activeBaseline = baselineByQuarter.get(active.quarter);

  const line = (values: (number | undefined)[]) =>
    values
      .flatMap((value, index) =>
        value === undefined ? [] : [`${scale.x(index)},${scale.y(value)}`],
      )
      .join(" ");
  const describe = (index: number) => {
    const point = points[index];
    const average = baselineByQuarter.get(point.quarter);

    return [
      `${formatQuarter(point.quarter)}: ${format(point[key])}`,
      average !== undefined && `${baselineLabel} ${format(average)}`,
    ]
      .filter(Boolean)
      .join(", ");
  };

  return (
    <figure className="flex min-w-0 flex-col gap-4 rounded-lg border border-border p-6">
      <figcaption className="flex flex-col gap-3">
        <span className="flex items-baseline justify-between gap-4 text-14">
          <span className="font-medium text-foreground">{title}</span>
          <span className="text-muted-foreground">{formatQuarter(active.quarter)}</span>
        </span>
        <span className="text-24 leading-tight font-medium tracking-tight text-foreground tabular-nums">
          {format(active[key])}
        </span>
        <span className="flex flex-col gap-x-4 gap-y-1 text-14 text-muted-foreground tabular-nums sm:flex-row sm:flex-wrap">
          <span>
            {previous
              ? `${formatDifference(active[key] - previous[key])} vs previous quarter`
              : "First quarter on record"}
          </span>
          <span>
            {yearAgo
              ? `${formatDifference(active[key] - yearAgo[key])} vs a year earlier`
              : "No figure a year earlier"}
          </span>
          <span>{`${formatCount(active.sampleSize)} deals`}</span>
        </span>
      </figcaption>

      <div
        ref={plotRef}
        className="touch-pan-y rounded-sm select-none"
        role="slider"
        tabIndex={0}
        aria-label={`${title}, ${label}, by quarter`}
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={shown + 1}
        aria-valuetext={describe(shown)}
        onPointerMove={(event) => {
          const { left } = event.currentTarget.getBoundingClientRect();
          onActiveIndexChange(scale.nearestIndex(event.clientX - left));
        }}
        onPointerDown={(event) => {
          const { left } = event.currentTarget.getBoundingClientRect();
          onActiveIndexChange(scale.nearestIndex(event.clientX - left));
        }}
        onPointerLeave={(event) => {
          // A finger leaves the chart on every lift: the quarter it tapped stays readable.
          if (event.pointerType === "mouse") onActiveIndexChange(null);
        }}
        onBlur={() => onActiveIndexChange(null)}
        onKeyDown={(event) => {
          const index = nextIndex(event.key, activeIndex, points.length);
          if (index === undefined) return;

          event.preventDefault();
          onActiveIndexChange(index);
        }}
      >
        <svg
          width="100%"
          height={CHART_HEIGHT}
          viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
          className="block"
          aria-hidden
        >
          <line
            x1={CHART_PADDING.left}
            x2={width - CHART_PADDING.right}
            y1={CHART_HEIGHT - CHART_PADDING.bottom}
            y2={CHART_HEIGHT - CHART_PADDING.bottom}
            className="stroke-border"
          />
          {activeIndex !== null && (
            <line
              x1={scale.x(shown)}
              x2={scale.x(shown)}
              y1={CHART_PADDING.top - 8}
              y2={CHART_HEIGHT - CHART_PADDING.bottom}
              className="stroke-muted-foreground"
            />
          )}
          {baseline && (
            <polyline
              points={line(points.map(({ quarter }) => baselineByQuarter.get(quarter)))}
              fill="none"
              className="stroke-muted-foreground"
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinejoin="round"
            />
          )}
          <polyline
            points={line(points.map((point) => point[key]))}
            fill="none"
            className="stroke-foreground"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {activeBaseline !== undefined && (
            <circle
              cx={scale.x(shown)}
              cy={scale.y(activeBaseline)}
              r={4}
              className="fill-muted-foreground stroke-background"
              strokeWidth={2}
            />
          )}
          {points.map((point, index) => (
            <g key={point.quarter}>
              <circle
                cx={scale.x(index)}
                cy={scale.y(point[key])}
                r={index === shown ? 6 : 4}
                className="fill-foreground stroke-background"
                strokeWidth={2}
              />
              {(index === shown ||
                (scale.showsLabel(index) &&
                  (activeIndex === null || Math.abs(index - shown) > 1))) && (
                <text
                  x={scale.x(index)}
                  y={CHART_HEIGHT - 10}
                  textAnchor="middle"
                  className={clsx(
                    "text-12",
                    index === shown
                      ? "fill-foreground font-medium"
                      : "fill-muted-foreground",
                  )}
                >
                  {formatShortQuarter(point.quarter)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      {baseline && (
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-14 tabular-nums">
          <li className="flex items-center gap-2">
            <LineKey />
            <span className="font-medium text-foreground">{format(active[key])}</span>
            <span className="text-muted-foreground">{label}</span>
          </li>
          {activeBaseline !== undefined && (
            <li className="flex items-center gap-2">
              <LineKey dashed />
              <span className="font-medium text-foreground">
                {format(activeBaseline)}
              </span>
              <span className="text-muted-foreground">{baselineLabel}</span>
            </li>
          )}
        </ul>
      )}
    </figure>
  );
};
