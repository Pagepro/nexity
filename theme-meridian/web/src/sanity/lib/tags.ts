// On every published fetch: `/api/revalidate-all` purges it.
export const GLOBAL_TAG = "sanity";

// Sanity's own tag for the documents a query depends on (`s1:abc`), as a Next cache tag. The
// `revalidate` function sends these after a publish; nothing purges the tags below on its own.
export const syncCacheTag = (syncTag: string) => `sanity:${syncTag}`;

export const SITEMAP_TAG = "sitemap";

// Keys are Sanity `_type` strings.
export const SANITY_TAGS = {
  site: "site",
  header: "header",
  footer: "footer",
  "chat-assistant": "chat-assistant",
  "global-section": "global-section",
  page: "page",
  post: "post",
  "case-study": "case-study",
  "blog-listing-page": "blog-listing-page",
  "case-studies-listing-page": "case-studies-listing-page",
  "podcast-listing-page": "podcast-listing-page",
  "podcast-episode": "podcast-episode",
  "benchmarks-listing-page": "benchmarks-listing-page",
  industry: "industry",
  benchmark: "benchmark",
  redirect: "redirect",
  rewrite: "rewrite",
} as const;

export type SanityTagType = keyof typeof SANITY_TAGS;
