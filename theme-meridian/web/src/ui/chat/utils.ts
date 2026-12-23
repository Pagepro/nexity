import type { ChatPromptItem, RoutePromptSet, TeamSummaryOutput } from "@/lib/chat/types";

import { PRICING_TOOL } from "./constants";

const withoutTrailingSlash = (pathname: string) =>
  pathname === "/" ? "/" : pathname.replace(/\/+$/, "");

/** The set for this exact path, else the longest set path it sits under, else the defaults. */
export const resolveRoutePrompts = (
  pathname: string,
  routePrompts: RoutePromptSet[],
  defaultPrompts: ChatPromptItem[],
): ChatPromptItem[] => {
  const path = withoutTrailingSlash(pathname);
  const match = routePrompts
    .filter(
      (entry) =>
        entry.path === path ||
        (entry.path !== "/" && path.startsWith(`${withoutTrailingSlash(entry.path)}/`)),
    )
    .sort((first, second) => second.path.length - first.path.length)[0];

  return match?.prompts.length ? match.prompts : defaultPrompts;
};

/** "/case-studies/finmo" → "Case studies". */
export const formatRouteLabel = (pathname: string): string => {
  const segment = pathname.split("/").find(Boolean);
  if (!segment) return "Home";

  const words = segment.replace(/-/g, " ");

  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** "/case-studies/finmo-sales-cycle" → "Finmo sales cycle": a link label for one page. */
export const formatPathLabel = (pathname: string): string => {
  const segment = pathname.split("/").findLast(Boolean);
  if (!segment) return "Home";

  const words = segment.replace(/-/g, " ");

  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const isMacLike = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

const QUOTE_PATTERN = /^> (.+)\n\n([\s\S]*)$/;

/** One line of page text the visitor selected, cut to `maxLength`. */
export const cleanQuote = (text: string, maxLength: number): string =>
  text.replace(/\s+/g, " ").trim().slice(0, maxLength);

/** The message the model reads: the selected text as a quoted first line, then the question. */
export const withQuote = (quote: string | null, question: string): string =>
  quote ? `> ${quote}\n\n${question}` : question;

export const splitQuote = (text: string): { quote: string | null; question: string } => {
  const match = text.match(QUOTE_PATTERN);

  return match
    ? { quote: match[1], question: match[2] }
    : { quote: null, question: text };
};

const BEFORE_AFTER_PATTERN = /^\D*(\d+(?:\.\d+)?)\s*(?:→|->|to)\s*(\d+(?:\.\d+)?)\D*$/;

/** "47 → 32" → both numbers, for a before/after bar pair. Null for any other value. */
export const parseBeforeAfter = (
  value: string,
): { before: number; after: number } | null => {
  const match = value.match(BEFORE_AFTER_PATTERN);

  return match ? { before: Number(match[1]), after: Number(match[2]) } : null;
};

/** The summary as plain text, for the clipboard and the body of an email. */
export const summaryToText = (summary: TeamSummaryOutput): string => {
  const site = summary.siteUrl.replace(/\/+$/, "");

  return [
    summary.title,
    summary.points.map((point) => `${point.label}: ${point.value}`).join("\n"),
    summary.openQuestions.length > 0 &&
      ["Open questions:", ...summary.openQuestions.map((item) => `- ${item}`)].join("\n"),
    summary.nextStep && `Next step: ${summary.nextStep}`,
    summary.sourcePaths.length > 0 &&
      ["Sources:", ...summary.sourcePaths.map((path) => `${site}${path}`)].join("\n"),
    `From a chat on ${site.replace(/^https?:\/\//, "")}, ${summary.createdOn}. Check prices and terms on the site before you rely on them.`,
  ]
    .filter(Boolean)
    .join("\n\n");
};

export const summaryMailto = (summary: TeamSummaryOutput): string =>
  `mailto:?subject=${encodeURIComponent(summary.title)}&body=${encodeURIComponent(summaryToText(summary))}`;

/**
 * One card per tool in a message. A model that calls the pricing tool once per plan gets
 * the comparison card instead of a stack of single-plan cards.
 */
export const mergeToolResults = (
  results: { toolName: string; output: unknown }[],
): { toolName: string; output: unknown }[] =>
  results
    .filter(
      (result, index) =>
        results.findLastIndex((other) => other.toolName === result.toolName) === index,
    )
    .map((result) => {
      const isRepeated =
        results.filter((other) => other.toolName === result.toolName).length > 1;

      return isRepeated && result.toolName === PRICING_TOOL && result.output
        ? { ...result, output: { ...result.output, requestedPlanName: null } }
        : result;
    });
