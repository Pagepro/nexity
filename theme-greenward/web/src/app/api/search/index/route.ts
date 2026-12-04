import type { SearchIndexItem } from "@/lib/chat/search-index";
import { client } from "@/sanity/lib/client";

const readClient = client.withConfig({ useCdn: true, stega: false });

const INTEGRATION_CATEGORY_LABELS: Record<string, string> = {
  crm: "CRM",
  comms: "Comms",
  data: "Data & BI",
  marketing: "Marketing",
  support: "Support",
};

interface RawSearchData {
  pages?: Array<{
    _id: string;
    title?: string | null;
    slug?: string | null;
    description?: string | null;
    pretitles?: Array<string | null> | null;
  }>;
  caseStudies?: Array<{
    _id: string;
    title?: string | null;
    category?: string | null;
    excerpt?: string | null;
    slug?: string | null;
    topMetric?: { value?: string | null; label?: string | null } | null;
  }>;
  posts?: Array<{
    _id: string;
    title?: string | null;
    category?: string | null;
    excerpt?: string | null;
    slug?: string | null;
  }>;
  podcasts?: Array<{
    _id: string;
    title?: string | null;
    episodeNumber?: number | null;
    topic?: string | null;
    summary?: string | null;
    slug?: string | null;
  }>;
  integrations?: Array<{
    _id: string;
    name?: string | null;
    category?: string | null;
  }>;
}

const SEARCH_INDEX_QUERY = `{
  "pages": *[_type == "page" && !(_id in path("drafts.**")) && metadata.noIndex != true] {
    _id,
    "title": coalesce(title, metadata.title),
    "slug": metadata.slug.current,
    "description": metadata.description,
    "pretitles": sections[].pretitle
  },
  "caseStudies": *[_type == "case-study" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0..19] {
    _id,
    "title": metadata.title,
    category,
    excerpt,
    "slug": metadata.slug.current,
    "topMetric": metrics[0] { value, label }
  },
  "posts": *[_type == "post" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0..29] {
    _id,
    "title": metadata.title,
    category,
    excerpt,
    "slug": metadata.slug.current
  },
  "podcasts": *[_type == "podcast-episode" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0..19] {
    _id,
    "title": metadata.title,
    episodeNumber,
    topic,
    summary,
    "slug": metadata.slug.current
  },
  "integrations": *[_type == "integration" && !(_id in path("drafts.**"))] | order(name asc) {
    _id,
    name,
    category
  }
}`;

export async function GET() {
  try {
    const raw = await readClient.fetch<RawSearchData>(SEARCH_INDEX_QUERY);
    const items: SearchIndexItem[] = [];

    for (const page of raw.pages ?? []) {
      const slug = page.slug?.trim();
      if (!slug || slug === "404" || slug === "privacy-policy") continue;
      const path =
        slug === "/" || slug === "index" ? "/" : `/${slug.replace(/^\/+/, "")}`;
      const title = path === "/" ? "Home" : page.title?.trim() || slug.replace(/-/g, " ");
      items.push({
        id: page._id,
        kind: "page",
        title,
        subtitle: page.description?.trim() || undefined,
        path,
        keywords: [
          title,
          path,
          page.description ?? "",
          ...(page.pretitles ?? []).filter(Boolean),
        ].join(" "),
      });
    }

    // Include key listing hubs so quick jump works for Blog, Case Studies, and Podcast.
    const listingHubs: SearchIndexItem[] = [
      {
        id: "hub-case-studies",
        kind: "page",
        title: "Case Studies",
        subtitle: "Customer win-rate, pipeline, and cycle-time results",
        path: "/case-studies",
        keywords: "case studies customers roi win rate saas fintech logistics ecommerce",
      },
      {
        id: "hub-blog",
        kind: "page",
        title: "Blog & Research",
        subtitle: "Win/loss playbooks, research reports, and product updates",
        path: "/blog",
        keywords: "blog articles research reports content strategy win loss",
      },
      {
        id: "hub-podcast",
        kind: "page",
        title: "Podcast",
        subtitle: "Conversations with revenue leaders on attribution and RevOps",
        path: "/podcast",
        keywords: "podcast episodes revops attribution signals",
      },
    ];
    items.push(...listingHubs);

    for (const cs of raw.caseStudies ?? []) {
      if (!cs.title || !cs.slug) continue;
      items.push({
        id: cs._id,
        kind: "case-study",
        title: cs.title,
        subtitle: cs.excerpt?.trim() || undefined,
        badge: cs.topMetric?.value || cs.category || undefined,
        path: `/case-studies/${cs.slug}`,
        keywords: [
          cs.title,
          cs.category ?? "",
          cs.excerpt ?? "",
          cs.topMetric?.value ?? "",
          cs.topMetric?.label ?? "",
        ].join(" "),
      });
    }

    for (const post of raw.posts ?? []) {
      if (!post.title || !post.slug) continue;
      items.push({
        id: post._id,
        kind: "post",
        title: post.title,
        subtitle: post.excerpt?.trim() || undefined,
        badge: post.category || undefined,
        path: `/blog/${post.slug}`,
        keywords: [post.title, post.category ?? "", post.excerpt ?? ""].join(" "),
      });
    }

    for (const ep of raw.podcasts ?? []) {
      if (!ep.title || !ep.slug) continue;
      items.push({
        id: ep._id,
        kind: "podcast",
        title: ep.title,
        subtitle: ep.summary?.trim() || undefined,
        badge: ep.episodeNumber ? `Ep. ${ep.episodeNumber}` : ep.topic || undefined,
        path: `/podcast/${ep.slug}`,
        keywords: [ep.title, ep.topic ?? "", ep.summary ?? ""].join(" "),
      });
    }

    for (const integration of raw.integrations ?? []) {
      if (!integration.name) continue;
      const categoryLabel =
        (integration.category && INTEGRATION_CATEGORY_LABELS[integration.category]) ||
        integration.category ||
        "Connector";
      items.push({
        id: integration._id,
        kind: "integration",
        title: integration.name,
        subtitle: `Native ${categoryLabel} integration`,
        badge: categoryLabel,
        path: "/features",
        keywords: `${integration.name} ${categoryLabel} integration connector sync`,
      });
    }

    return Response.json(
      { items },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      },
    );
  } catch (error) {
    console.error("[/api/search/index] error:", error);
    return Response.json({ items: [] }, { status: 200 });
  }
}
