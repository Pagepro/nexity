import clsx from "clsx";

// The chart pieces of an insight card. Every number they draw also stands next to them
// as text, so the shapes are decoration for assistive tech.

const toPercent = (share: number) =>
  `${Math.round(Math.min(Math.max(share, 0), 1) * 100)}%`;

export const BigStat = ({ value, caption }: { value: string; caption: string }) => (
  <div className="flex flex-col gap-1">
    <span className="text-30 leading-none font-medium tracking-tight text-foreground tabular-nums">
      {value}
    </span>
    <span className="text-12 text-muted-foreground">{caption}</span>
  </div>
);

export const ChartLabel = ({ children }: { children: string }) => (
  <span className="text-10 font-medium tracking-wider text-muted-foreground uppercase">
    {children}
  </span>
);

/** A labelled value with a bar under it. `share` is 0 to 1; null draws the row without a bar. */
export const BarRow = ({
  label,
  value,
  share,
  tone = "ink",
}: {
  label: string;
  value: string;
  share: number | null;
  tone?: "ink" | "muted";
}) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-baseline justify-between gap-2 text-12">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground tabular-nums">{value}</span>
    </div>
    {share !== null && (
      <svg aria-hidden className="h-1.5 w-full">
        <rect width="100%" height="100%" rx="3" className="fill-border" />
        <rect
          width={toPercent(share)}
          height="100%"
          rx="3"
          className={tone === "ink" ? "fill-foreground" : "fill-muted-foreground"}
        />
      </svg>
    )}
  </div>
);

const MAX_SEGMENTS = 12;

/** "8 of 10" as filled and empty segments; past 12 it falls back to one bar. */
export const SegmentMeter = ({
  label,
  filled,
  total,
}: {
  label: string;
  filled: number;
  total: number;
}) => {
  const value = `${filled} of ${total}`;

  if (total > MAX_SEGMENTS) {
    return <BarRow label={label} value={value} share={filled / total} />;
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-2 text-12">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground tabular-nums">{value}</span>
      </div>
      <div aria-hidden className="flex gap-0.5">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={clsx(
              "h-1.5 flex-1 rounded-full",
              index < filled ? "bg-foreground" : "bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
};
