export interface Metric {
  value?: string | null;
  label?: string | null;
}

interface MetricsCardProps {
  metrics: Metric[];
}

export const MetricsCard = ({ metrics }: MetricsCardProps) => (
  <dl className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:auto-cols-fr sm:grid-flow-col">
    {metrics.map((metric, index) => (
      <div
        key={index}
        className="flex flex-col-reverse items-center justify-center gap-2 bg-card px-6 py-7 text-center"
      >
        <dt className="text-14 leading-snug text-muted-foreground">{metric.label}</dt>
        <dd className="font-heading text-40 leading-none font-normal tracking-tight text-primary tabular-nums md:text-45">
          {metric.value}
        </dd>
      </div>
    ))}
  </dl>
);
