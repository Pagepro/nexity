"use client";

import clsx from "clsx";
import { Check, Copy, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { TeamSummaryOutput } from "@/lib/chat/types";

import { CardShell, CardTitle } from "./card-parts";
import { ACTION_LINK_CLASS, CHIP_CLASS, PRIMARY_PILL_CLASS } from "./constants";
import { ChartLabel } from "./insight-parts";
import { formatPathLabel, summaryMailto, summaryToText } from "./utils";

const COPIED_LABEL_MS = 2000;

export const TeamSummaryCard = ({
  data,
  onNavigate,
}: {
  data: TeamSummaryOutput;
  onNavigate: () => void;
}) => {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryToText(data));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }

    window.setTimeout(() => setCopyState("idle"), COPIED_LABEL_MS);
  };

  return (
    <CardShell label="Summary for your team" aside={data.createdOn}>
      <CardTitle>{data.title}</CardTitle>

      <dl className="flex flex-col divide-y divide-border rounded-md border border-border bg-card">
        {data.points.map((point) => (
          <div key={point.label} className="flex flex-col gap-0.5 px-3 py-2">
            <dt className="text-12 text-muted-foreground">{point.label}</dt>
            <dd className="text-14 text-foreground">{point.value}</dd>
          </div>
        ))}
      </dl>

      {data.openQuestions.length > 0 && (
        <div className="flex flex-col gap-1">
          <ChartLabel>Open questions</ChartLabel>
          <ul className="flex list-disc flex-col gap-1 pl-4 text-14 text-foreground">
            {data.openQuestions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      )}

      {data.nextStep && (
        <p className="text-14 text-foreground">
          <span className="font-medium">Next step:</span> {data.nextStep}
        </p>
      )}

      {data.sourcePaths.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {data.sourcePaths.map((path) => (
            <li key={path}>
              <Link
                href={path}
                onClick={onNavigate}
                className={clsx(CHIP_CLASS, "block")}
              >
                {formatPathLabel(path)}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className={clsx(PRIMARY_PILL_CLASS, "h-8 px-3 text-12")}
        >
          {copyState === "copied" ? (
            <Check aria-hidden className="size-3.5" />
          ) : (
            <Copy aria-hidden className="size-3.5" />
          )}
          <span aria-live="polite">
            {copyState === "copied"
              ? "Copied"
              : copyState === "failed"
                ? "Copy failed"
                : "Copy summary"}
          </span>
        </button>
        <a href={summaryMailto(data)} className={ACTION_LINK_CLASS}>
          <Mail aria-hidden className="size-3.5" />
          Open in email
        </a>
      </div>

      <p className="text-12 text-muted-foreground">
        Built from this chat. Check prices and terms on the site before you rely on them.
      </p>
    </CardShell>
  );
};
