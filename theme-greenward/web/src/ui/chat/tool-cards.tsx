"use client";

import { ArrowUpRight, Check, CheckCircle2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface PricingOutput {
  sourcePath: string;
  footnote: string | null;
  plans: Array<{
    name: string;
    description: string | null;
    monthlyPrice: string;
    yearlyPrice: string | null;
    priceSuffix: string | null;
    badge: string | null;
    features: string[];
  }>;
  requestedPlanName?: string;
  estimate?: {
    reps: number;
    recommendedPlan: string;
    monthlyEstimate: string | null;
    billingNote: string;
  };
}

interface CaseStudiesOutput {
  caseStudies: Array<{
    id: string;
    title: string;
    category: string | null;
    excerpt: string | null;
    path: string;
    metrics: Array<{ value: string; label: string }>;
  }>;
}

interface IntegrationsOutput {
  totalCount: number;
  matched: Array<{ name: string; category: string }>;
  missingRequested: string[];
  sourcePath: string;
}

interface VerifiedFactsOutput {
  facts: Array<{
    topic: string;
    label: string;
    summary: string;
    highlights: string[];
    sourcePath?: string | null;
  }>;
}

interface SearchKnowledgeOutput {
  hits: Array<{
    type: string;
    title: string;
    path: string;
    snippet: string;
  }>;
}

interface DemoHandoffOutput {
  heading: string;
  description: string;
  teamContext: string;
  conversationSummary: string;
  route: string;
}

interface ContentGapOutput {
  logged: boolean;
  persistedToSanity: boolean;
  question: string;
  route: string;
  note: string;
}

const DemoHandoffCard = ({ data }: { data: DemoHandoffOutput }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/chat/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim(),
          teamContext: data.teamContext,
          route: data.route,
          conversationSummary: data.conversationSummary,
        }),
      });
      const json = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(json.error || "Could not submit your request.");
      } else {
        setConfirmation(
          json.message || "Demo request saved with your conversation context.",
        );
      }
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-border bg-card-muted p-3.5 text-[13px]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-10 tracking-wide text-muted-foreground uppercase">
          Book a Demo
        </span>
        <span className="text-[11px] font-semibold text-primary">Summary included</span>
      </div>
      <div className="font-heading text-20 leading-tight text-foreground">
        {data.heading}
      </div>
      <p className="mt-1 text-12 text-muted-foreground">{data.description}</p>
      <div className="mt-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-12 text-muted-foreground">
        <strong className="font-medium text-foreground">Focus:</strong> {data.teamContext}
      </div>

      {confirmation ? (
        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-primary/25 bg-accent-soft p-2.5 text-12 font-medium text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{confirmation}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-2.5 flex flex-col gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (optional)"
            className="rounded-lg border border-border-strong bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Work email (e.g. alex@company.com)"
            className="rounded-lg border border-border-strong bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          {error && <p className="text-12 text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {submitting ? "Sending request..." : "Request tailored walkthrough →"}
          </button>
        </form>
      )}
    </div>
  );
};

export const ChatToolCard = ({
  toolName,
  output,
  onAskFollowup,
}: {
  toolName: string;
  output: unknown;
  onAskFollowup: (prompt: string) => void;
}) => {
  if (!output || typeof output !== "object") return null;

  if (toolName === "getPricingAndEstimate") {
    const data = output as PricingOutput;
    if (!data.plans?.length) return null;

    const requestedPlan = data.requestedPlanName
      ? data.plans.find(
          (p) => p.name.toLowerCase() === data.requestedPlanName?.toLowerCase(),
        )
      : undefined;

    const recommendedPlan = data.estimate
      ? data.plans.find(
          (p) => p.name.toLowerCase() === data.estimate?.recommendedPlan.toLowerCase(),
        )
      : undefined;

    const focusedPlan = recommendedPlan ?? requestedPlan;
    const ctaPlanName = focusedPlan?.name ?? "Greenward";

    return (
      <div className="dark mt-2.5 rounded-xl border border-border bg-background p-3.5 text-[13px] text-foreground">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-10 tracking-wide text-accent-lime uppercase">
            {data.estimate
              ? "Recommended Plan"
              : focusedPlan
                ? `${focusedPlan.name} Plan`
                : "Plans & Pricing"}
          </span>
          {focusedPlan?.badge && (
            <span className="text-[11px] font-semibold text-accent-lime">
              {focusedPlan.badge}
            </span>
          )}
        </div>

        <div className="font-heading text-22 leading-tight">
          {data.estimate && focusedPlan
            ? `${focusedPlan.name} · ${data.estimate.reps} seats`
            : focusedPlan
              ? focusedPlan.name
              : "Compare plans"}
        </div>

        {data.estimate && focusedPlan ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-card p-2">
              <div className="text-[11px] text-muted-foreground">Estimated</div>
              <div className="mt-0.5 font-mono text-15 font-semibold text-accent-lime">
                {data.estimate.monthlyEstimate}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-2">
              <div className="text-[11px] text-muted-foreground">Annual rate</div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold text-foreground">
                {focusedPlan.yearlyPrice || focusedPlan.monthlyPrice}
                {focusedPlan.priceSuffix || ""}
              </div>
            </div>
          </div>
        ) : focusedPlan ? (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border bg-card p-2">
              <div className="text-[11px] text-muted-foreground">Annual billing</div>
              <div className="mt-0.5 font-mono text-15 font-semibold text-accent-lime">
                {focusedPlan.yearlyPrice || focusedPlan.monthlyPrice}
                {focusedPlan.priceSuffix || ""}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-card p-2">
              <div className="text-[11px] text-muted-foreground">Monthly billing</div>
              <div className="mt-0.5 font-mono text-[13px] font-semibold text-foreground">
                {focusedPlan.monthlyPrice}
                {focusedPlan.priceSuffix || ""}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {data.plans.slice(0, 3).map((plan) => (
              <div
                key={plan.name}
                className="rounded-lg border border-border bg-card p-2"
              >
                <div className="truncate text-[11px] text-muted-foreground">
                  {plan.name}
                </div>
                <div className="mt-0.5 font-mono text-[13px] font-semibold text-accent-lime">
                  {plan.yearlyPrice || plan.monthlyPrice}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              onAskFollowup(
                `I'd like to book a demo for ${data.estimate ? `${data.estimate.reps} seats on ${ctaPlanName}` : ctaPlanName}`,
              )
            }
            className="text-12 font-semibold text-accent-lime hover:underline"
          >
            Book a tailored demo →
          </button>
          <Link
            href={data.sourcePath}
            className="inline-flex items-center gap-1 text-12 text-muted-foreground hover:text-foreground"
          >
            <span>View pricing</span>
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    );
  }

  if (toolName === "findCaseStudies") {
    const data = output as CaseStudiesOutput;
    const lead = data.caseStudies?.[0];
    if (!lead) return null;

    return (
      <div className="mt-2.5 rounded-xl border border-border bg-card-muted p-3.5 text-[13px]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-10 tracking-wide text-muted-foreground uppercase">
            Customer Story
          </span>
          {lead.category && (
            <span className="font-mono text-[11px] text-primary uppercase">
              {lead.category}
            </span>
          )}
        </div>
        <div className="font-heading text-20 leading-snug text-foreground">
          {lead.title}
        </div>
        {lead.metrics.length > 0 && (
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {lead.metrics.slice(0, 3).map((metric) => (
              <div
                key={metric.label}
                className="rounded-lg border border-border bg-card p-2"
              >
                <div className="font-mono text-15 font-semibold text-primary">
                  {metric.value}
                </div>
                <div className="line-clamp-2 text-[11px] leading-tight text-muted-foreground">
                  {metric.label}
                </div>
              </div>
            ))}
          </div>
        )}
        <Link
          href={lead.path}
          className="mt-2.5 inline-flex items-center gap-1 text-12 font-semibold text-primary hover:underline"
        >
          <span>Read full case study</span>
          <ArrowUpRight className="size-3.5" />
        </Link>
      </div>
    );
  }

  if (toolName === "checkIntegrations") {
    const data = output as IntegrationsOutput;
    return (
      <div className="mt-2.5 rounded-xl border border-border bg-card-muted p-3.5 text-[13px]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-10 tracking-wide text-muted-foreground uppercase">
            Native Integrations · {data.totalCount}
          </span>
          <Link
            href={data.sourcePath}
            className="inline-flex items-center gap-1 text-12 font-medium text-primary hover:underline"
          >
            <span>All integrations</span>
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {data.matched.slice(0, 10).map((item) => (
            <span
              key={item.name}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-12 font-medium text-foreground"
            >
              <Check className="size-3 text-primary" />
              <span>{item.name}</span>
            </span>
          ))}
        </div>
        {data.missingRequested.length > 0 && (
          <p className="mt-2 text-12 text-muted-foreground">
            Not listed in native connectors:{" "}
            <strong className="text-foreground">
              {data.missingRequested.join(", ")}
            </strong>
          </p>
        )}
      </div>
    );
  }

  if (toolName === "getVerifiedFacts") {
    const data = output as VerifiedFactsOutput;
    const fact = data.facts?.[0];
    if (!fact) return null;

    return (
      <div className="mt-2.5 rounded-xl border border-border bg-card-muted p-3.5 text-[13px]">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="rounded-full border border-primary/25 bg-accent-soft px-2 py-0.5 font-mono text-10 tracking-wide text-primary uppercase">
            Key Highlights
          </span>
          {fact.sourcePath && (
            <Link
              href={fact.sourcePath}
              className="inline-flex items-center gap-1 text-12 text-primary hover:underline"
            >
              <span>Learn more</span>
              <ArrowUpRight className="size-3" />
            </Link>
          )}
        </div>
        <div className="font-medium text-foreground">{fact.label}</div>
        {fact.highlights.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fact.highlights.map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground"
              >
                <Check className="size-3 text-primary" />
                <span>{badge}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (toolName === "searchSiteKnowledge") {
    const data = output as SearchKnowledgeOutput;
    if (!data.hits?.length) return null;

    const uniqueByPath = data.hits.filter(
      (hit, idx, arr) => arr.findIndex((other) => other.path === hit.path) === idx,
    );

    return (
      <div className="mt-2 flex flex-wrap gap-1.5 border-t border-dashed border-border pt-2">
        {uniqueByPath.slice(0, 3).map((hit, idx) => (
          <Link
            key={`${hit.path}-${idx}`}
            href={hit.path}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card-muted px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <span className="font-mono text-10 font-semibold text-primary">
              [{idx + 1}]
            </span>
            <span className="max-w-[12rem] truncate">{hit.title}</span>
          </Link>
        ))}
      </div>
    );
  }

  if (toolName === "offerDemoHandoff") {
    return <DemoHandoffCard data={output as DemoHandoffOutput} />;
  }

  if (toolName === "logContentGap") {
    const data = output as ContentGapOutput;
    return (
      <div className="dark mt-2.5 rounded-xl border border-border bg-background p-3.5 text-12 text-foreground">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 font-mono text-10 text-accent-lime uppercase">
            <Sparkles className="size-3" />
            <span>Team Follow-up</span>
          </span>
          <span className="text-[11px] font-semibold text-accent-lime">
            Noted for team
          </span>
        </div>
        <p className="text-muted-foreground">{data.note}</p>
        <button
          type="button"
          onClick={() =>
            onAskFollowup(`I'd like to talk to your team about: ${data.question}`)
          }
          className="mt-2 text-12 font-semibold text-accent-lime hover:underline"
        >
          Ask our team directly →
        </button>
      </div>
    );
  }

  return null;
};
