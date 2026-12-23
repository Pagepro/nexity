import "server-only";
import { createClient } from "next-sanity";
import crypto from "node:crypto";

import { loadMarkdown } from "@/lib/markdown/load-markdown";
import { apiVersion, dataset, projectId } from "@/sanity/lib/env";
import { fetchPublished } from "@/sanity/lib/fetch-published";
import { loadBenchmarks } from "@/sanity/lib/queries/benchmarks";
import {
  ChatCaseStudiesQuery,
  ChatIntegrationsQuery,
  ChatPageSlugsQuery,
  ChatPodcastEpisodesQuery,
  ChatPostsQuery,
  ChatPricingQuery,
} from "@/sanity/lib/queries/chat-knowledge";
import { SANITY_TAGS } from "@/sanity/lib/tags";
import type {
  ChatCaseStudiesQueryResult,
  ChatIntegrationsQueryResult,
  ChatPageSlugsQueryResult,
  ChatPodcastEpisodesQueryResult,
  ChatPostsQueryResult,
  ChatPricingQueryResult,
} from "@/types/sanity.types";

import { toBenchmarksOutput } from "./benchmarks";
import { estimateFor, toPricingPlan } from "./pricing";
import { redactPii } from "./redact-pii";
import { chunkMarkdown, scoreChunk, searchTerms, snippet } from "./search-text";
import type {
  BenchmarksOutput,
  CaseStudyCard,
  ContentGapOutput,
  IntegrationsOutput,
  PricingOutput,
  PricingPlan,
  SiteKnowledgeHit,
  VerifiedFactItem,
} from "./types";

const MAX_CASE_STUDIES = 3;
const MAX_INTEGRATIONS = 12;
const MAX_HITS = 5;
const SNIPPET_LENGTH = 480;

const pagePath = (slug: string | null | undefined): string => {
  const clean = (slug ?? "").replace(/^\/+|\/+$/g, "");

  return clean && clean !== "index" ? `/${clean}` : "/";
};

export const getPricing = async (
  seats?: number,
  planName?: string,
): Promise<PricingOutput> => {
  const page = await fetchPublished<ChatPricingQueryResult>({
    query: ChatPricingQuery,
    tags: [SANITY_TAGS.page],
  });

  const plans: PricingPlan[] = (page?.plans ?? []).map(toPricingPlan);

  const wantedPlan = planName?.trim().toLowerCase();

  return {
    sourcePath: pagePath(page?.slug ?? "pricing"),
    footnote: page?.footnote ?? null,
    plans,
    requestedPlanName:
      (wantedPlan &&
        plans.find((plan) => plan.name.toLowerCase().includes(wantedPlan))?.name) ||
      null,
    estimate: seats ? estimateFor(plans, seats) : null,
  };
};

export const getCaseStudies = async (query?: string): Promise<CaseStudyCard[]> => {
  const documents = await fetchPublished<ChatCaseStudiesQueryResult>({
    query: ChatCaseStudiesQuery,
    tags: [SANITY_TAGS["case-study"]],
  });

  const cards: CaseStudyCard[] = documents.map((document) => ({
    id: document._id,
    title: document.title ?? "Customer case study",
    category: document.category,
    excerpt: document.excerpt,
    path: document.slug ? `/case-studies/${document.slug}` : "/case-studies",
    metrics: document.metrics ?? [],
  }));

  const terms = searchTerms(query ?? "");
  if (terms.length === 0) return cards.slice(0, MAX_CASE_STUDIES);

  return cards
    .map((card) => ({
      card,
      score: scoreChunk(
        {
          heading: `${card.title} ${card.category ?? ""}`,
          text: `${card.excerpt ?? ""} ${card.metrics
            .map((metric) => `${metric.value} ${metric.label}`)
            .join(" ")}`,
        },
        terms,
      ),
    }))
    .sort((first, second) => second.score - first.score)
    .slice(0, MAX_CASE_STUDIES)
    .map(({ card }) => card);
};

export const getIndustryBenchmarks = async (
  industry?: string,
): Promise<BenchmarksOutput> =>
  toBenchmarksOutput(await loadBenchmarks(fetchPublished), industry);

export const getIntegrations = async (
  requestedTools?: string[],
): Promise<IntegrationsOutput> => {
  const all = await fetchPublished<ChatIntegrationsQueryResult>({
    query: ChatIntegrationsQuery,
  });

  const requested = (requestedTools ?? []).map((tool) => tool.trim()).filter(Boolean);
  const base = { totalCount: all.length, sourcePath: "/features" };

  if (requested.length === 0) {
    return {
      ...base,
      requestedCount: 0,
      matched: all.slice(0, MAX_INTEGRATIONS),
      missingRequested: [],
    };
  }

  const matched: IntegrationsOutput["matched"] = [];
  const missingRequested: string[] = [];

  for (const tool of requested) {
    const needle = tool.toLowerCase();
    const hit = all.find((integration) => {
      const name = integration.name.toLowerCase();

      return name.includes(needle) || needle.includes(name);
    });

    if (!hit) missingRequested.push(tool);
    else if (!matched.some((item) => item.name === hit.name)) matched.push(hit);
  }

  return {
    ...base,
    requestedCount: matched.length + missingRequested.length,
    matched,
    missingRequested,
  };
};

export const filterVerifiedFacts = (
  facts: VerifiedFactItem[],
  topic?: string,
): VerifiedFactItem[] => {
  const terms = searchTerms(topic ?? "");
  if (terms.length === 0) return facts;

  const matching = facts.filter(
    (fact) =>
      scoreChunk(
        {
          heading: `${fact.topic} ${fact.label}`,
          text: `${fact.summary} ${fact.highlights.join(" ")}`,
        },
        terms,
      ) > 0,
  );

  return matching.length ? matching : facts;
};

interface ScoredHit {
  hit: SiteKnowledgeHit;
  score: number;
}

// Pages are searched through their Markdown twin (`/x.md`): the same text a visitor
// reads, every section type included, with the HTML route's cache tags.
const searchPages = async (terms: string[]): Promise<ScoredHit[]> => {
  const slugs = await fetchPublished<ChatPageSlugsQueryResult>({
    query: ChatPageSlugsQuery,
    tags: [SANITY_TAGS.page],
  });
  const paths = slugs.map(pagePath);
  const pages = await Promise.all(paths.map((path) => loadMarkdown(path)));

  return pages.flatMap((page, index) =>
    chunkMarkdown(page?.markdown ?? "").map((chunk) => ({
      score: scoreChunk(chunk, terms),
      hit: {
        type: "page" as const,
        title: chunk.heading || paths[index],
        path: paths[index],
        snippet: snippet(chunk.text, SNIPPET_LENGTH),
      },
    })),
  );
};

const searchPosts = async (terms: string[]): Promise<ScoredHit[]> => {
  const posts = await fetchPublished<ChatPostsQueryResult>({
    query: ChatPostsQuery,
    tags: [SANITY_TAGS.post],
  });

  return posts.map((post) => ({
    score: scoreChunk(
      { heading: post.title ?? "", text: `${post.excerpt ?? ""} ${post.bodyText}` },
      terms,
    ),
    hit: {
      type: "post" as const,
      title: post.title ?? "Blog post",
      path: post.slug ? `/blog/${post.slug}` : "/blog",
      snippet: snippet(post.excerpt || post.bodyText, SNIPPET_LENGTH),
    },
  }));
};

const searchEpisodes = async (terms: string[]): Promise<ScoredHit[]> => {
  const episodes = await fetchPublished<ChatPodcastEpisodesQueryResult>({
    query: ChatPodcastEpisodesQuery,
    tags: [SANITY_TAGS["podcast-episode"]],
  });

  return episodes.map((episode) => ({
    score: scoreChunk(
      {
        heading: episode.title ?? "",
        text: `${episode.summary ?? ""} ${episode.notesText}`,
      },
      terms,
    ),
    hit: {
      type: "podcast" as const,
      title: episode.title ?? "Podcast episode",
      path: episode.slug ? `/podcast/${episode.slug}` : "/podcast",
      snippet: snippet(episode.summary || episode.notesText, SNIPPET_LENGTH),
    },
  }));
};

export const searchSite = async (query: string): Promise<SiteKnowledgeHit[]> => {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];

  const scored = (
    await Promise.all([searchPages(terms), searchPosts(terms), searchEpisodes(terms)])
  ).flat();

  return scored
    .filter(({ score }) => score > 0)
    .sort((first, second) => second.score - first.score)
    .slice(0, MAX_HITS)
    .map(({ hit }) => hit);
};

const GAP_NOTE =
  "The site doesn't answer this yet. I've passed your question to the Meridian team.";
const GAP_NOTE_NOT_SAVED =
  "The site doesn't answer this yet. The Meridian team can answer it directly.";

export const logContentGap = async ({
  question,
  route,
  reason,
}: {
  question: string;
  route: string;
  reason: string;
}): Promise<ContentGapOutput> => {
  const safeQuestion = redactPii(question).slice(0, 300);
  const token = process.env.SANITY_API_WRITE_TOKEN?.trim();

  if (!token)
    return { isLogged: false, question: safeQuestion, note: GAP_NOTE_NOT_SAVED };

  try {
    // A `drafts.` id is never returned to an anonymous query, even on a public dataset.
    await createClient({ projectId, dataset, apiVersion, token, useCdn: false }).create({
      _id: `drafts.chat-gap-${crypto.randomUUID()}`,
      _type: "chat-gap",
      question: safeQuestion,
      route: route.slice(0, 120),
      reason: redactPii(reason).slice(0, 400),
      status: "new",
      askedAt: new Date().toISOString(),
    });

    return { isLogged: true, question: safeQuestion, note: GAP_NOTE };
  } catch (error) {
    console.error("Chat gap write failed:", error);

    return { isLogged: false, question: safeQuestion, note: GAP_NOTE_NOT_SAVED };
  }
};
