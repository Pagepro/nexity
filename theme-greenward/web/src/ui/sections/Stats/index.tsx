import { stegaClean } from "next-sanity";

import sectionProps from "@/lib/sectionProps";
import { cn } from "@/lib/utils";
import RichText from "@/ui/RichText";

import { StatValue } from "./client-lazy";
import { StatsProps } from "./types";

const GRID_COLUMNS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
};

const Stats = ({ layout, textAlign, content, stats, ...props }: StatsProps) => {
  if (!stats?.length) {
    return null;
  }

  const isBand = stegaClean(layout) === "band";
  const isCentered = stegaClean(textAlign) === "center";
  const columnsClass = GRID_COLUMNS[stats.length] ?? GRID_COLUMNS[4];

  if (isBand) {
    return (
      <section className="py-10 md:py-16" {...sectionProps(props)}>
        <div className="section">
          <dl
            data-reveal=""
            className={cn(
              "grid gap-px overflow-hidden rounded-xl border border-border bg-border",
              columnsClass,
              isCentered && "mx-auto max-w-5xl",
            )}
          >
            {stats.map((stat) => (
              <div
                key={stat._key}
                className={cn(
                  "flex flex-col-reverse gap-2 bg-card p-7 md:p-8",
                  isCentered && "items-center text-center",
                )}
              >
                <dt className="text-14 leading-snug text-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="font-heading text-44 leading-none font-normal tracking-[-0.025em] text-primary tabular-nums md:text-60">
                  <StatValue value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    );
  }

  return (
    <section
      className="bg-section-surface border-y border-border py-14 md:py-20"
      {...sectionProps(props)}
    >
      <div className="section flex flex-col items-center gap-10">
        {content && (
          <div
            data-reveal=""
            className="richtext flex max-w-2xl flex-col items-center text-center text-balance"
          >
            <RichText value={content} />
          </div>
        )}

        <dl
          data-reveal=""
          data-reveal-delay={content ? "pair" : undefined}
          className={cn(
            "grid w-full gap-px overflow-hidden rounded-xl border border-border bg-border",
            columnsClass,
          )}
        >
          {stats.map((stat) => (
            <div
              key={stat._key}
              className="flex flex-col-reverse gap-2 bg-card p-7 md:p-8"
            >
              <dt className="text-14 leading-snug text-muted-foreground">{stat.label}</dt>
              <dd className="font-heading text-44 leading-none font-normal tracking-[-0.025em] text-primary tabular-nums md:text-60">
                <StatValue value={stat.value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default Stats;
