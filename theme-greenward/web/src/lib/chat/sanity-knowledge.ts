import "server-only";
import { createClient } from "next-sanity";
import crypto from "node:crypto";

import { client } from "@/sanity/lib/client";
import { apiVersion, dataset, projectId } from "@/sanity/lib/env";
import {
  getChatAssistantServerConfig,
  type VerifiedFactItem,
} from "@/sanity/lib/queries/chat-assistant";

import { redactPii } from "./redact-pii";

const readClient = client.withConfig({ useCdn: true, stega: false });

const getWriteClient = () => {
  const writeToken =
    process.env.SANITY_API_WRITE_TOKEN || process.env.SANITY_API_TOKEN || "";

  if (!writeToken) return null;

  return createClient({
    projectId,
    dataset,
    apiVersion,
    token: writeToken,
    useCdn: false,
  });
};

export interface SanityPricingPlan {
  name: string;
  description: string | null;
  monthlyPrice: string;
  yearlyPrice: string | null;
  priceSuffix: string | null;
  badge: string | null;
  features: string[];
}

export interface PricingLookupResult {
  sourcePath: string;
  monthlyLabel: string | null;
  yearlyLabel: string | null;
  footnote: string | null;
  plans: SanityPricingPlan[];
  requestedPlanName?: string;
  estimate?: {
    reps: number;
    recommendedPlan: string;
    monthlyEstimate: string | null;
    billingNote: string;
  };
}

const parseDollarNumber = (price?: string | null): number | null => {
  if (!price) return null;
  const match = price.replace(/,/g, "").match(/\$?\s*(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
};

const parseSeatLimit = (features: string[]): number | "unlimited" | null => {
  for (const feature of features) {
    if (/unlimited\s+(?:team\s+)?(?:seats|users|reps)/i.test(feature)) {
      return "unlimited";
    }
    const match = feature.match(/(\d+)\s+(?:team\s+)?(?:seats|users|reps)/i);
    if (match) return Number(match[1]);
  }
  return null;
};

export const fetchPricingFromSanity = async (
  reps?: number,
  planName?: string,
): Promise<PricingLookupResult> => {
  const data = await readClient.fetch<{
    slug?: string | null;
    monthlyLabel?: string | null;
    yearlyLabel?: string | null;
    footnote?: string | null;
    plans?: Array<{
      name?: string;
      description?: string | null;
      monthlyPrice?: string;
      yearlyPrice?: string | null;
      priceSuffix?: string | null;
      badge?: string | null;
      features?: string[];
    }>;
  } | null>(
    `*[_type == "page" && count(sections[_type == "pricing"]) > 0] | order(select(metadata.slug.current == "pricing" => 0, 1) asc)[0] {
      "slug": metadata.slug.current,
      "monthlyLabel": sections[_type == "pricing"][0].monthlyLabel,
      "yearlyLabel": sections[_type == "pricing"][0].yearlyLabel,
      "footnote": sections[_type == "pricing"][0].footnote,
      "plans": sections[_type == "pricing"][0].plans[] {
        name,
        description,
        monthlyPrice,
        yearlyPrice,
        priceSuffix,
        badge,
        features
      }
    }`,
  );

  const plans: SanityPricingPlan[] = (data?.plans ?? []).map((p) => ({
    name: p.name ?? "Plan",
    description: p.description ?? null,
    monthlyPrice: p.monthlyPrice ?? "Custom",
    yearlyPrice: p.yearlyPrice ?? null,
    priceSuffix: p.priceSuffix ?? null,
    badge: p.badge ?? null,
    features: p.features ?? [],
  }));

  const sourcePath =
    data?.slug && data.slug !== "index" && data.slug !== "/"
      ? `/${data.slug.replace(/^\/+/, "")}`
      : "/pricing";

  let estimate: PricingLookupResult["estimate"];
  if (reps && reps > 0 && plans.length > 0) {
    const matchingBySeatCap = plans.find((plan) => {
      const limit = parseSeatLimit(plan.features);
      if (limit === "unlimited") return true;
      return typeof limit === "number" && reps <= limit;
    });
    const featured =
      plans.find((p) => Boolean(p.badge)) ?? plans[Math.min(1, plans.length - 1)];
    const chosen =
      matchingBySeatCap ??
      (reps <= 3 ? plans[0] : reps > 10 ? plans[plans.length - 1] : featured);
    const unitYearly = parseDollarNumber(chosen.yearlyPrice || chosen.monthlyPrice);
    const isPerSeat = /seat|user|rep/i.test(chosen.priceSuffix || "");
    const monthlyEstimate =
      unitYearly === null
        ? "Custom quote"
        : isPerSeat
          ? `$${(unitYearly * reps).toLocaleString("en-US")}/mo`
          : `$${unitYearly.toLocaleString("en-US")}${chosen.priceSuffix || "/mo"}`;

    estimate = {
      reps,
      recommendedPlan: chosen.name,
      monthlyEstimate,
      billingNote: chosen.yearlyPrice
        ? `Based on ${chosen.yearlyPrice}${chosen.priceSuffix || ""} annual billing`
        : chosen.monthlyPrice,
    };
  }

  const requestedPlanName = planName?.trim()
    ? plans.find((p) => p.name.toLowerCase().includes(planName.trim().toLowerCase()))
        ?.name
    : undefined;

  return {
    sourcePath,
    monthlyLabel: data?.monthlyLabel ?? "Monthly",
    yearlyLabel: data?.yearlyLabel ?? "Annual",
    footnote: data?.footnote ?? null,
    plans,
    requestedPlanName,
    estimate,
  };
};

export interface SanityCaseStudyCard {
  id: string;
  title: string;
  category: string | null;
  excerpt: string | null;
  path: string;
  metrics: Array<{ value: string; label: string }>;
}

export const fetchCaseStudiesFromSanity = async (
  query?: string,
): Promise<SanityCaseStudyCard[]> => {
  const docs = await readClient.fetch<
    Array<{
      _id: string;
      title?: string;
      category?: string | null;
      excerpt?: string | null;
      slug?: string;
      metrics?: Array<{ value?: string; label?: string }>;
    }>
  >(
    `*[_type == "case-study"] | order(publishedAt desc)[0..7] {
      _id,
      "title": metadata.title,
      category,
      excerpt,
      "slug": metadata.slug.current,
      metrics[] { value, label }
    }`,
  );

  const normalized = (docs ?? []).map((doc) => ({
    id: doc._id,
    title: doc.title ?? "Customer case study",
    category: doc.category ?? null,
    excerpt: doc.excerpt ?? null,
    path: doc.slug ? `/case-studies/${doc.slug}` : "/case-studies",
    metrics: (doc.metrics ?? [])
      .filter((m) => m.value && m.label)
      .map((m) => ({ value: m.value!, label: m.label! })),
  }));

  if (!query?.trim()) return normalized.slice(0, 3);

  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scored = normalized
    .map((item) => {
      const haystack =
        `${item.title} ${item.category ?? ""} ${item.excerpt ?? ""} ${item.metrics.map((m) => `${m.value} ${m.label}`).join(" ")}`.toLowerCase();
      const score = terms.reduce(
        (acc, term) => acc + (haystack.includes(term) ? 1 : 0),
        0,
      );
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((s) => s.item);
};

export interface SanityIntegrationResult {
  totalCount: number;
  matched: Array<{ name: string; category: string }>;
  missingRequested: string[];
  allCategories: string[];
  sourcePath: string;
}

export const fetchIntegrationsFromSanity = async (
  requestedTools?: string[],
): Promise<SanityIntegrationResult> => {
  const docs = await readClient.fetch<Array<{ name?: string; category?: string }>>(
    `*[_type == "integration"] | order(category asc, name asc) { name, category }`,
  );

  const all = (docs ?? [])
    .filter((d) => d.name)
    .map((d) => ({ name: d.name!, category: d.category ?? "General" }));

  const allCategories = [...new Set(all.map((d) => d.category))];
  const cleanedTools = (requestedTools ?? []).map((t) => t.trim()).filter(Boolean);

  if (!cleanedTools.length) {
    return {
      totalCount: all.length,
      matched: all.slice(0, 12),
      missingRequested: [],
      allCategories,
      sourcePath: "/features",
    };
  }

  const matched: Array<{ name: string; category: string }> = [];
  const missingRequested: string[] = [];

  for (const toolName of cleanedTools) {
    const needle = toolName.toLowerCase();
    const hit = all.find(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        needle.includes(item.name.toLowerCase()) ||
        item.category.toLowerCase().includes(needle),
    );
    if (hit) {
      if (!matched.some((m) => m.name === hit.name)) matched.push(hit);
    } else {
      missingRequested.push(toolName);
    }
  }

  return {
    totalCount: all.length,
    matched: matched.length ? matched : all.slice(0, 8),
    missingRequested,
    allCategories,
    sourcePath: "/features",
  };
};

export const fetchVerifiedFactsFromSanity = async (
  topic?: string,
): Promise<VerifiedFactItem[]> => {
  const config = await getChatAssistantServerConfig();
  if (!topic?.trim()) return config.verifiedFacts;

  const needle = topic.toLowerCase();
  const filtered = config.verifiedFacts.filter((f) =>
    `${f.topic} ${f.label} ${f.summary} ${f.highlights.join(" ")}`
      .toLowerCase()
      .includes(needle),
  );

  return filtered.length ? filtered : config.verifiedFacts;
};

export interface SiteKnowledgeHit {
  type: string;
  title: string;
  path: string;
  snippet: string;
}

export const searchSiteKnowledgeFromSanity = async (
  query: string,
): Promise<SiteKnowledgeHit[]> => {
  const [pages, posts, podcasts] = await Promise.all([
    readClient.fetch<
      Array<{
        title?: string;
        slug?: string;
        faqs?: Array<{ q?: string; a?: string }>;
        texts?: string[];
      }>
    >(
      `*[_type == "page"] {
        "title": coalesce(metadata.title, title),
        "slug": metadata.slug.current,
        "faqs": sections[_type == "faq"][].items[]{ "q": question, "a": answer },
        "texts": [
          ...sections[].pretitle,
          ...sections[].content[].children[].text,
          ...sections[_type == "feature-grid"][].cards[].title,
          ...sections[_type == "feature-grid"][].cards[].description,
          ...sections[_type == "bento-grid"][].cards[].title,
          ...sections[_type == "bento-grid"][].cards[].description,
          ...sections[_type == "split-sections"][].rows[].content[].children[].text,
          ...sections[_type == "comparison-table"][].featureGroups[].rows[].label,
          ...sections[_type == "stats"][].items[].label
        ]
      }`,
    ),
    readClient.fetch<
      Array<{ title?: string; slug?: string; excerpt?: string; bodyText?: string }>
    >(
      `*[_type == "post"] | order(publishedAt desc)[0..10] {
        "title": metadata.title,
        "slug": metadata.slug.current,
        excerpt,
        "bodyText": pt::text(body)[0..700]
      }`,
    ),
    readClient.fetch<
      Array<{ title?: string; slug?: string; summary?: string; notesText?: string }>
    >(
      `*[_type == "podcast-episode"] | order(publishedAt desc)[0..6] {
        "title": metadata.title,
        "slug": metadata.slug.current,
        summary,
        "notesText": pt::text(showNotes)[0..400]
      }`,
    ),
  ]);

  const terms = query
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const candidates: Array<{ hit: SiteKnowledgeHit; score: number }> = [];

  for (const page of pages ?? []) {
    const path =
      !page.slug || page.slug === "index" || page.slug === "/"
        ? "/"
        : `/${page.slug.replace(/^\/+/, "")}`;
    for (const faq of page.faqs ?? []) {
      if (!faq.q || !faq.a) continue;
      const hay = `${faq.q} ${faq.a}`.toLowerCase();
      const score = terms.reduce((s, t) => s + (hay.includes(t) ? 3 : 0), 0);
      if (score > 0) {
        candidates.push({
          score,
          hit: {
            type: "faq",
            title: faq.q,
            path,
            snippet: faq.a.slice(0, 320),
          },
        });
      }
    }

    const joined = (page.texts ?? []).filter(Boolean).join(" ").replace(/\s+/g, " ");
    if (joined) {
      const hay = `${page.title ?? ""} ${joined}`.toLowerCase();
      const score = terms.reduce((s, t) => s + (hay.includes(t) ? 2 : 0), 0);
      if (score > 0) {
        candidates.push({
          score,
          hit: {
            type: "page",
            title: page.title ?? path,
            path,
            snippet: joined.slice(0, 380),
          },
        });
      }
    }
  }

  for (const post of posts ?? []) {
    const hay =
      `${post.title ?? ""} ${post.excerpt ?? ""} ${post.bodyText ?? ""}`.toLowerCase();
    const score = terms.reduce((s, t) => s + (hay.includes(t) ? 2 : 0), 0);
    if (score > 0) {
      candidates.push({
        score,
        hit: {
          type: "post",
          title: post.title ?? "Blog post",
          path: post.slug ? `/blog/${post.slug}` : "/blog",
          snippet: (post.excerpt || post.bodyText || "").slice(0, 320),
        },
      });
    }
  }

  for (const ep of podcasts ?? []) {
    const hay =
      `${ep.title ?? ""} ${ep.summary ?? ""} ${ep.notesText ?? ""}`.toLowerCase();
    const score = terms.reduce((s, t) => s + (hay.includes(t) ? 2 : 0), 0);
    if (score > 0) {
      candidates.push({
        score,
        hit: {
          type: "podcast",
          title: ep.title ?? "Podcast episode",
          path: ep.slug ? `/podcast/${ep.slug}` : "/podcast",
          snippet: (ep.summary || ep.notesText || "").slice(0, 300),
        },
      });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((c) => c.hit);
};

export const logContentGapToSanity = async ({
  question,
  route,
  reason,
}: {
  question: string;
  route: string;
  reason: string;
}) => {
  const safeQuestion = redactPii(question).slice(0, 300);
  const safeReason = redactPii(reason).slice(0, 400);

  const writeClient = getWriteClient();
  if (!writeClient) {
    return {
      logged: false,
      persistedToSanity: false,
      question: safeQuestion,
      route,
      note: "We don't have a published answer on this yet, so we've noted your question for our team.",
    };
  }

  try {
    // Prefix with `drafts.` so the document stays private even on a public Sanity dataset
    // (anonymous GROQ queries cannot read documents in dotted namespaces).
    const created = await writeClient.create({
      _id: `drafts.chat-gap-${crypto.randomUUID()}`,
      _type: "chat-gap",
      question: safeQuestion,
      route: route.slice(0, 120),
      reason: safeReason,
      status: "new",
      askedAt: new Date().toISOString(),
    });

    return {
      logged: true,
      persistedToSanity: true,
      documentId: created._id,
      question: safeQuestion,
      route,
      note: "We've shared your question with the Greenward team so we can follow up directly.",
    };
  } catch {
    return {
      logged: false,
      persistedToSanity: false,
      question: safeQuestion,
      route,
      note: "We don't have a published answer on this yet, so we've noted your question for our team.",
    };
  }
};
