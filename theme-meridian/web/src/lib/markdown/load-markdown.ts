import { PageQuery } from "@/app/(frontend)/[[...slug]]/query";
import { buildTrend } from "@/lib/benchmarks/calc";
import resolveUrl from "@/lib/resolveUrl";
import { resolveSeoTitle } from "@/lib/seo-title";
import { fetchPublished } from "@/sanity/lib/fetch-published";
import {
  BenchmarksListingPageQuery,
  IndustryDetailQuery,
  loadBenchmarks,
  loadIndustryRecords,
} from "@/sanity/lib/queries/benchmarks";
import {
  BlogListingPageQuery,
  PostDetailQuery,
  buildBlogPostsPageQuery,
} from "@/sanity/lib/queries/blog";
import {
  CaseStudiesListingPageQuery,
  CaseStudyDetailQuery,
  buildCaseStudiesPageQuery,
} from "@/sanity/lib/queries/case-studies";
import { fetchGlobalSections } from "@/sanity/lib/queries/global-sections";
import {
  PodcastEpisodeDetailQuery,
  PodcastListingPageQuery,
  buildPodcastEpisodesPageQuery,
} from "@/sanity/lib/queries/podcast";
import {
  SANITY_TAGS,
  caseStudyTag,
  industryTag,
  pageTag,
  podcastEpisodeTag,
  postTag,
} from "@/sanity/lib/tags";
import type {
  BenchmarksListingPageQueryResult,
  BlogListingPageQueryResult,
  BlogPostsPageQueryResult,
  CaseStudiesListingPageQueryResult,
  CaseStudiesPageQueryResult,
  CaseStudyDetailQueryResult,
  IndustryDetailQueryResult,
  PageQueryResult,
  PodcastEpisodeDetailQueryResult,
  PodcastEpisodesPageQueryResult,
  PodcastListingPageQueryResult,
  PostDetailQueryResult,
} from "@/types/sanity.types";

import {
  benchmarksListingPageToMarkdown,
  blogListingPageToMarkdown,
  caseStudiesListingPageToMarkdown,
  caseStudyToMarkdown,
  episodeToMarkdown,
  industryToMarkdown,
  pageToMarkdown,
  podcastListingPageToMarkdown,
  postToMarkdown,
  type MarkdownFrontmatter,
} from "./documents";
import { markdownContext } from "./server-context";
import type { MarkdownContext } from "./types";

// Keep the queries, params and cache tags the same as the HTML routes, so an edit purges both.

// A safety cap, not a page size (the Markdown has no pagination). GROQ slices take literals only.
const LISTING_LIMIT = 1000;

export interface MarkdownResult {
  markdown: string;
  canonicalUrl: string;
}

type SectionsInput = Parameters<typeof pageToMarkdown>[0]["sections"];

interface MetaSource {
  metadata?: {
    title?: string | null;
    seoTitle?: string | null;
    description?: string | null;
    canonical?: string | null;
  } | null;
  _updatedAt?: string | null;
}

const frontmatterOf = (
  document: MetaSource,
  url: string,
  extra: {
    title?: string | null;
    excerpt?: string | null;
    publishedAt?: string | null;
  } = {},
): MarkdownFrontmatter => ({
  title: resolveSeoTitle(document.metadata, extra.title) || extra.title || "",
  description: document.metadata?.description?.trim() || extra.excerpt?.trim() || null,
  url: document.metadata?.canonical?.trim() || url,
  published: extra.publishedAt ?? null,
  updated: document._updatedAt ?? null,
});

const result = (markdown: string, meta: MarkdownFrontmatter): MarkdownResult => ({
  markdown,
  canonicalUrl: meta.url,
});

const globalsFor = (slug: string) => fetchGlobalSections(slug, fetchPublished);

// The benchmark table and inline figures can sit in any document, at any depth.
const contextFor = async (...content: unknown[]): Promise<MarkdownContext> =>
  /"_type":"benchmark(-table|Value)"/.test(JSON.stringify(content))
    ? { ...markdownContext, benchmarks: await loadBenchmarks(fetchPublished) }
    : markdownContext;

const loadPage = async (slug: string): Promise<MarkdownResult | null> => {
  const page = await fetchPublished<PageQueryResult>({
    query: PageQuery,
    params: { slug },
    tags: [SANITY_TAGS.page, pageTag(slug)],
  });
  if (!page) return null;

  const globals = await globalsFor(slug);
  const meta = frontmatterOf(page, resolveUrl(page), { title: page.metadata?.title });

  return result(
    pageToMarkdown({
      meta,
      title: page.metadata?.title || page.title,
      sections: [
        ...globals.before,
        ...(page.sections ?? []),
        ...globals.after,
      ] as SectionsInput,
      context: await contextFor(page, globals),
    }),
    meta,
  );
};

const loadPost = async (slug: string): Promise<MarkdownResult | null> => {
  const post = await fetchPublished<PostDetailQueryResult>({
    query: PostDetailQuery,
    params: { slug: `blog/${slug}`, documentSlug: slug },
    tags: [SANITY_TAGS.post, postTag(slug)],
  });
  if (!post) return null;

  const globals = await globalsFor(`blog/${slug}`);
  const url = resolveUrl({
    _type: "post",
    metadata: { slug: { _type: "slug", current: slug } },
  });
  const meta = frontmatterOf(post, url, {
    title: post.title,
    excerpt: post.excerpt,
    publishedAt: post.publishedAt,
  });

  return result(
    postToMarkdown({
      meta,
      document: post,
      globals: globals as Parameters<typeof postToMarkdown>[0]["globals"],
      context: await contextFor(post, globals),
    }),
    meta,
  );
};

const loadCaseStudy = async (slug: string): Promise<MarkdownResult | null> => {
  const caseStudy = await fetchPublished<CaseStudyDetailQueryResult>({
    query: CaseStudyDetailQuery,
    params: { slug: `case-studies/${slug}`, documentSlug: slug },
    tags: [SANITY_TAGS["case-study"], caseStudyTag(slug)],
  });
  if (!caseStudy) return null;

  const globals = await globalsFor(`case-studies/${slug}`);
  const url = resolveUrl({
    _type: "case-study",
    metadata: { slug: { _type: "slug", current: slug } },
  });
  const meta = frontmatterOf(caseStudy, url, {
    title: caseStudy.title,
    excerpt: caseStudy.excerpt,
    publishedAt: caseStudy.publishedAt,
  });

  return result(
    caseStudyToMarkdown({
      meta,
      document: caseStudy,
      globals: globals as Parameters<typeof caseStudyToMarkdown>[0]["globals"],
      context: await contextFor(caseStudy, globals),
    }),
    meta,
  );
};

const loadEpisode = async (slug: string): Promise<MarkdownResult | null> => {
  const episode = await fetchPublished<PodcastEpisodeDetailQueryResult>({
    query: PodcastEpisodeDetailQuery,
    params: { slug: `podcast/${slug}`, documentSlug: slug },
    tags: [SANITY_TAGS["podcast-episode"], podcastEpisodeTag(slug)],
  });
  if (!episode) return null;

  const globals = await globalsFor(`podcast/${slug}`);
  const url = resolveUrl({
    _type: "podcast-episode",
    metadata: { slug: { _type: "slug", current: slug } },
  });
  const meta = frontmatterOf(episode, url, {
    title: episode.title,
    excerpt: episode.summary,
    publishedAt: episode.publishedAt,
  });

  return result(
    episodeToMarkdown({
      meta,
      document: episode,
      globals: globals as Parameters<typeof episodeToMarkdown>[0]["globals"],
      context: await contextFor(episode, globals),
    }),
    meta,
  );
};

const withListingItems = <TItems>(
  sections: unknown[] | null | undefined,
  type: string,
  items: Record<string, TItems>,
) =>
  (sections ?? []).map((section) =>
    (section as { _type?: string } | null)?._type === type
      ? { ...(section as object), ...items }
      : section,
  );

const loadBlogListing = async (): Promise<MarkdownResult | null> => {
  const page = await fetchPublished<BlogListingPageQueryResult>({
    query: BlogListingPageQuery,
    params: { slug: "blog" },
    tags: [SANITY_TAGS["blog-listing-page"]],
  });
  if (!page) return null;

  const featured = page.featuredPost;
  const [posts, globals] = await Promise.all([
    fetchPublished<BlogPostsPageQueryResult>({
      query: buildBlogPostsPageQuery(0, LISTING_LIMIT),
      params: { category: "", q: "", excludeIds: featured?._id ? [featured._id] : [] },
      tags: [SANITY_TAGS.post],
    }),
    globalsFor("blog"),
  ]);
  const meta = frontmatterOf(page, resolveUrl({ _type: "blog-listing-page" }), {
    title: page.title,
  });

  return result(
    blogListingPageToMarkdown({
      meta,
      page: { ...page, title: page.metadata?.title || page.title },
      featured,
      sections: [
        ...globals.before,
        ...withListingItems(page.sections, "blog-listing", { posts: posts?.posts ?? [] }),
        ...globals.after,
      ] as SectionsInput,
      context: await contextFor(page, globals),
    }),
    meta,
  );
};

const loadCaseStudiesListing = async (): Promise<MarkdownResult | null> => {
  const page = await fetchPublished<CaseStudiesListingPageQueryResult>({
    query: CaseStudiesListingPageQuery,
    params: { slug: "case-studies" },
    tags: [SANITY_TAGS["case-studies-listing-page"]],
  });
  if (!page) return null;

  const featured = page.featuredCaseStudy;
  const [caseStudies, globals] = await Promise.all([
    fetchPublished<CaseStudiesPageQueryResult>({
      query: buildCaseStudiesPageQuery(0, LISTING_LIMIT),
      params: { category: "", q: "", excludeIds: featured?._id ? [featured._id] : [] },
      tags: [SANITY_TAGS["case-study"]],
    }),
    globalsFor("case-studies"),
  ]);
  const meta = frontmatterOf(page, resolveUrl({ _type: "case-studies-listing-page" }), {
    title: page.title,
  });

  return result(
    caseStudiesListingPageToMarkdown({
      meta,
      page: { ...page, title: page.metadata?.title || page.title },
      featured,
      sections: [
        ...globals.before,
        ...withListingItems(page.sections, "case-studies-listing", {
          caseStudies: caseStudies?.caseStudies ?? [],
        }),
        ...globals.after,
      ] as SectionsInput,
      context: await contextFor(page, globals),
    }),
    meta,
  );
};

const loadPodcastListing = async (): Promise<MarkdownResult | null> => {
  const page = await fetchPublished<PodcastListingPageQueryResult>({
    query: PodcastListingPageQuery,
    params: { slug: "podcast" },
    tags: [SANITY_TAGS["podcast-listing-page"], SANITY_TAGS["podcast-episode"]],
  });
  if (!page) return null;

  const featured = page.featuredEpisode;
  const [episodes, globals] = await Promise.all([
    fetchPublished<PodcastEpisodesPageQueryResult>({
      query: buildPodcastEpisodesPageQuery(0, LISTING_LIMIT),
      params: {
        topic: "",
        season: 0,
        q: "",
        excludeIds: featured?._id ? [featured._id] : [],
      },
      tags: [SANITY_TAGS["podcast-episode"]],
    }),
    globalsFor("podcast"),
  ]);
  const meta = frontmatterOf(page, resolveUrl({ _type: "podcast-listing-page" }), {
    title: page.title,
  });

  return result(
    podcastListingPageToMarkdown({
      meta,
      page,
      featured,
      sections: [
        ...globals.before,
        ...withListingItems(page.sections, "podcast-listing", {
          episodes: episodes?.episodes ?? [],
        }),
        ...globals.after,
      ] as SectionsInput,
      context: await contextFor(page, globals),
    }),
    meta,
  );
};

const loadBenchmarksListing = async (): Promise<MarkdownResult | null> => {
  const page = await fetchPublished<BenchmarksListingPageQueryResult>({
    query: BenchmarksListingPageQuery,
    params: { slug: "benchmarks" },
    tags: [SANITY_TAGS["benchmarks-listing-page"]],
  });
  if (!page) return null;

  const [benchmarks, globals] = await Promise.all([
    loadBenchmarks(fetchPublished),
    globalsFor("benchmarks"),
  ]);
  const meta = frontmatterOf(page, resolveUrl({ _type: "benchmarks-listing-page" }), {
    title: page.title,
  });

  return result(
    benchmarksListingPageToMarkdown({
      meta,
      page,
      sections: [
        ...globals.before,
        ...(page.sections ?? []),
        ...globals.after,
      ] as SectionsInput,
      context: { ...markdownContext, benchmarks },
    }),
    meta,
  );
};

const loadIndustry = async (slug: string): Promise<MarkdownResult | null> => {
  const industry = await fetchPublished<IndustryDetailQueryResult>({
    query: IndustryDetailQuery,
    params: { documentSlug: slug },
    tags: [SANITY_TAGS.industry, industryTag(slug)],
  });
  if (!industry) return null;

  const [benchmarks, globals] = await Promise.all([
    loadBenchmarks(fetchPublished),
    globalsFor(`benchmarks/${slug}`),
  ]);
  const trend = benchmarks
    ? buildTrend(
        await loadIndustryRecords(industry._id, benchmarks.quarter, fetchPublished),
        benchmarks.quarter,
      )
    : [];
  const url = resolveUrl({
    _type: "industry",
    metadata: { slug: { _type: "slug", current: slug } },
  });
  const meta = frontmatterOf(industry, url, {
    title: `${industry.title ?? "Industry"} sales benchmarks`,
    excerpt: industry.summary,
  });

  return result(
    industryToMarkdown({
      meta,
      document: industry,
      globals: globals as Parameters<typeof industryToMarkdown>[0]["globals"],
      trend,
      context: { ...markdownContext, benchmarks },
    }),
    meta,
  );
};

// Keep in sync with the dedicated routes in `app/(frontend)/`.
const ROUTED_LOADERS: Record<
  string,
  {
    listing: () => Promise<MarkdownResult | null>;
    detail: (slug: string) => Promise<MarkdownResult | null>;
  }
> = {
  blog: { listing: loadBlogListing, detail: loadPost },
  "case-studies": { listing: loadCaseStudiesListing, detail: loadCaseStudy },
  podcast: { listing: loadPodcastListing, detail: loadEpisode },
  benchmarks: { listing: loadBenchmarksListing, detail: loadIndustry },
};

/** `contentPath` must already be normalised (`/`, `/pricing`, `/blog/my-post`). */
export const loadMarkdown = async (
  contentPath: string,
): Promise<MarkdownResult | null> => {
  const segments = contentPath.split("/").filter(Boolean);
  if (segments.length === 0) return loadPage("/");

  const routed = ROUTED_LOADERS[segments[0]];
  if (routed) {
    if (segments.length === 1) return routed.listing();
    if (segments.length === 2) return routed.detail(segments[1]);

    return null;
  }

  // The catchall stores a page's slug without its leading slash (`about`, `a/b`).
  return loadPage(segments.join("/"));
};
