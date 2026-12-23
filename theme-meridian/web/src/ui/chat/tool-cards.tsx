"use client";

import clsx from "clsx";
import Link from "next/link";

import type { ChatToolName, ChatToolOutputs } from "@/lib/chat/types";

import {
  CardAction,
  CardLink,
  CardShell,
  CardTitle,
  CheckBadge,
  StatCell,
} from "./card-parts";
import { CHIP_CLASS } from "./constants";
import { DemoHandoffCard } from "./demo-handoff-card";
import { BarRow, BigStat, ChartLabel, SegmentMeter } from "./insight-parts";
import { TeamSummaryCard } from "./team-summary-card";
import { parseBeforeAfter } from "./utils";

interface CardProps<TName extends ChatToolName> {
  data: ChatToolOutputs[TName];
  onAsk: (question: string) => void;
  onNavigate: () => void;
}

const MAX_PLAN_ROWS = 4;
const MAX_METRICS = 3;
const MAX_SOURCES = 3;

const priceOf = (price: string | null, suffix: string | null) =>
  price ? `${price}${suffix ?? ""}` : null;

const seatsLabel = (limit: number | "unlimited" | null) =>
  limit === null ? "" : limit === "unlimited" ? "Unlimited seats" : `${limit} seats`;

const PricingCard = ({ data, onAsk, onNavigate }: CardProps<"getPricingAndEstimate">) => {
  if (data.plans.length === 0) return null;

  const { estimate } = data;
  const focusedName = estimate?.recommendedPlan ?? data.requestedPlanName;
  const plan = data.plans.find((candidate) => candidate.name === focusedName);
  const monthlyPrice = plan && (priceOf(plan.monthlyPrice, plan.priceSuffix) ?? "");
  const annualPrice = plan && priceOf(plan.yearlyPrice, plan.priceSuffix);
  const highestRate = Math.max(
    ...data.plans.map((candidate) => candidate.monthlyRate ?? 0),
  );

  return (
    <CardShell
      label={estimate ? "Plan that fits" : plan ? "Plan" : "Plans compared"}
      aside={plan?.badge}
      isInsight
    >
      {plan && (
        <CardTitle>
          {estimate ? `${plan.name} for ${estimate.seats} seats` : plan.name}
        </CardTitle>
      )}

      {plan && monthlyPrice && (
        <BigStat
          value={annualPrice ?? monthlyPrice}
          caption={
            annualPrice
              ? `billed annually, or ${monthlyPrice} billed monthly`
              : plan.monthlyRate === null
                ? "priced per contract"
                : "billed monthly"
          }
        />
      )}

      {estimate && typeof estimate.seatLimit === "number" && (
        <SegmentMeter
          label="Seats used"
          filled={estimate.seats}
          total={estimate.seatLimit}
        />
      )}

      {plan && estimate?.yearlyCost && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <ChartLabel>{`A year on ${plan.name}`}</ChartLabel>
          <BarRow
            label="Billed monthly"
            value={estimate.yearlyCost.monthlyBilling}
            share={1}
            tone="muted"
          />
          <BarRow
            label="Billed annually"
            value={estimate.yearlyCost.annualBilling}
            share={estimate.yearlyCost.annualShare}
          />
          <p className="text-14 text-foreground">
            Annual billing saves{" "}
            <span className="font-medium">{estimate.yearlyCost.saving}</span> a year (
            {estimate.yearlyCost.savingPercent}%).
          </p>
        </div>
      )}

      {!plan && (
        <div className="flex flex-col gap-2">
          {data.plans.slice(0, MAX_PLAN_ROWS).map((candidate) => (
            <BarRow
              key={candidate.name}
              label={[candidate.name, seatsLabel(candidate.seatLimit)]
                .filter(Boolean)
                .join(" · ")}
              value={
                priceOf(candidate.monthlyPrice, candidate.priceSuffix) ??
                candidate.monthlyPrice
              }
              share={
                candidate.monthlyRate !== null && highestRate > 0
                  ? candidate.monthlyRate / highestRate
                  : null
              }
            />
          ))}
        </div>
      )}

      {data.footnote && <p className="text-12 text-muted-foreground">{data.footnote}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardAction
          variant="primary"
          onClick={() =>
            onAsk(
              plan
                ? `I'd like to book a demo of the ${plan.name} plan.`
                : "I'd like to book a demo.",
            )
          }
        >
          Book free demo
        </CardAction>
        <CardLink href={data.sourcePath} onNavigate={onNavigate}>
          See pricing
        </CardLink>
      </div>
    </CardShell>
  );
};

const CaseStudyCard = ({ data, onNavigate }: CardProps<"findCaseStudies">) => {
  const [caseStudy] = data.caseStudies;
  if (!caseStudy) return null;

  const [headline, ...rest] = caseStudy.metrics.slice(0, MAX_METRICS);
  const charted = rest.find((metric) => parseBeforeAfter(metric.value));
  const change = charted && parseBeforeAfter(charted.value);
  const peak = change ? Math.max(change.before, change.after) : 0;
  const cells = rest.filter((metric) => metric !== charted);

  return (
    <CardShell label="Customer result" aside={caseStudy.category} isInsight>
      <CardTitle>{caseStudy.title}</CardTitle>
      {headline && <BigStat value={headline.value} caption={headline.label} />}
      {charted && change && peak > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <ChartLabel>{charted.label}</ChartLabel>
          <BarRow
            label="Before"
            value={String(change.before)}
            share={change.before / peak}
            tone="muted"
          />
          <BarRow
            label="With Meridian"
            value={String(change.after)}
            share={change.after / peak}
          />
        </div>
      )}
      {cells.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {cells.map((metric) => (
            <StatCell key={metric.label} label={metric.label} value={metric.value} />
          ))}
        </div>
      )}
      <CardLink href={caseStudy.path} onNavigate={onNavigate}>
        Read the case study
      </CardLink>
    </CardShell>
  );
};

const IntegrationsCard = ({ data, onNavigate }: CardProps<"checkIntegrations">) => {
  const { requestedCount } = data;

  return (
    <CardShell
      label={requestedCount ? "Your stack" : `Integrations · ${data.totalCount}`}
      isInsight={requestedCount > 0}
    >
      {requestedCount > 0 && (
        <>
          <BigStat
            value={`${data.matched.length} of ${requestedCount}`}
            caption="tools you asked about connect"
          />
          <SegmentMeter
            label="Connected"
            filled={data.matched.length}
            total={requestedCount}
          />
        </>
      )}
      {data.matched.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {data.matched.map((integration) => (
            <CheckBadge key={integration.name}>{integration.name}</CheckBadge>
          ))}
        </ul>
      )}
      {data.missingRequested.length > 0 && (
        <p className="text-12 text-muted-foreground">
          Not in the list:{" "}
          <span className="font-medium text-foreground">
            {data.missingRequested.join(", ")}
          </span>
        </p>
      )}
      <CardLink href={data.sourcePath} onNavigate={onNavigate}>
        All integrations
      </CardLink>
    </CardShell>
  );
};

const BenchmarksCard = ({ data, onNavigate }: CardProps<"getIndustryBenchmarks">) => {
  const { industry, industries } = data;
  if (industries.length === 0) return null;

  const source = `${data.edition} data`;
  const longest = Math.max(...industries.map(({ cycleDays }) => cycleDays));

  return (
    <CardShell label="Benchmark" aside={source} isInsight>
      {industry ? (
        <>
          <CardTitle>{industry.name}</CardTitle>
          <BigStat
            value={industry.cycle}
            caption={["to close a deal", industry.trend && `${industry.trend} in a year`]
              .filter(Boolean)
              .join(" · ")}
          />
          <div className="grid grid-cols-2 gap-2">
            <StatCell label="Win rate" value={industry.winRate} />
            <StatCell label="Deal value" value={industry.dealValue} />
            <StatCell label="Stakeholders" value={industry.stakeholders} />
            <StatCell label="Deals in the sample" value={industry.deals} />
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <ChartLabel>Days to close a deal</ChartLabel>
          {industries.map((item) => (
            <BarRow
              key={item.path}
              label={item.name}
              value={item.cycle}
              share={longest > 0 ? item.cycleDays / longest : null}
            />
          ))}
        </div>
      )}
      <CardLink href={data.sourcePath} onNavigate={onNavigate}>
        {industry ? `See ${industry.name} benchmarks` : "See all benchmarks"}
      </CardLink>
    </CardShell>
  );
};

const VerifiedFactCard = ({ data, onNavigate }: CardProps<"getVerifiedFacts">) => {
  const [fact] = data.facts;
  if (!fact) return null;

  return (
    <CardShell label="Verified">
      <CardTitle>{fact.label}</CardTitle>
      {fact.highlights.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {fact.highlights.map((highlight) => (
            <CheckBadge key={highlight}>{highlight}</CheckBadge>
          ))}
        </ul>
      )}
      {fact.sourcePath && (
        <CardLink href={fact.sourcePath} onNavigate={onNavigate}>
          Read more
        </CardLink>
      )}
    </CardShell>
  );
};

const SourcesCard = ({ data, onNavigate }: CardProps<"searchSiteKnowledge">) => {
  const sources = data.hits
    .filter(
      (hit, index, hits) => hits.findIndex((other) => other.path === hit.path) === index,
    )
    .slice(0, MAX_SOURCES);
  if (sources.length === 0) return null;

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
      <span className="text-10 font-medium tracking-wider text-muted-foreground uppercase">
        Sources
      </span>
      <ul className="flex flex-wrap gap-1.5">
        {sources.map((source) => (
          <li key={source.path} className="max-w-full">
            <Link
              href={source.path}
              onClick={onNavigate}
              className={clsx(CHIP_CLASS, "block truncate")}
            >
              {source.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

const ContentGapCard = ({ data, onAsk }: CardProps<"logContentGap">) => (
  <CardShell label={data.isLogged ? "Passed to the team" : "Not on the site yet"}>
    <p className="text-14 text-foreground">{data.note}</p>
    <CardAction onClick={() => onAsk(`I'd like to ask your team: ${data.question}`)}>
      Ask the team
    </CardAction>
  </CardShell>
);

const CARDS: {
  [TName in ChatToolName]: (props: CardProps<TName>) => React.ReactNode;
} = {
  getPricingAndEstimate: PricingCard,
  findCaseStudies: CaseStudyCard,
  checkIntegrations: IntegrationsCard,
  getIndustryBenchmarks: BenchmarksCard,
  getVerifiedFacts: VerifiedFactCard,
  searchSiteKnowledge: SourcesCard,
  offerDemoHandoff: ({ data }) => <DemoHandoffCard data={data} />,
  logContentGap: ContentGapCard,
  // Shown as chips under the conversation (see ChatDrawer), not as a card.
  suggestFollowUps: () => null,
  summariseForTeam: ({ data, onNavigate }) => (
    <TeamSummaryCard data={data} onNavigate={onNavigate} />
  ),
};

const isToolName = (name: string): name is ChatToolName => name in CARDS;

export const ChatToolCard = ({
  toolName,
  output,
  onAsk,
  onNavigate,
}: {
  toolName: string;
  output: unknown;
  onAsk: (question: string) => void;
  onNavigate: () => void;
}) => {
  if (!output || typeof output !== "object" || !isToolName(toolName)) return null;

  // The output is what our own tool returned on the server, typed there by `ChatToolOutputs`.
  const Card = CARDS[toolName] as (props: CardProps<ChatToolName>) => React.ReactNode;

  return (
    <Card
      data={output as ChatToolOutputs[ChatToolName]}
      onAsk={onAsk}
      onNavigate={onNavigate}
    />
  );
};
