// The header search's "Jump to" list: every published document with its own URL, matched
// in the browser as the visitor types. Pure, so the test runner can load it.

export type SearchItemKind = "page" | "case-study" | "post" | "podcast" | "benchmark";

export interface SearchIndexItem {
  id: string;
  kind: SearchItemKind;
  title: string;
  /** A short detail shown next to the kind: a category, a headline metric. */
  badge: string | null;
  path: string;
  /** Lower-cased text the query is matched against, beyond the title. */
  keywords: string;
}

interface RawDocument {
  _id: string;
  title: string | null;
  slug: string | null;
  description?: string | null;
  badge?: string | null;
}

export interface RawSearchIndex {
  pages: RawDocument[];
  listings: (Omit<RawDocument, "slug"> & { _type: string })[];
  caseStudies: RawDocument[];
  posts: RawDocument[];
  episodes: RawDocument[];
  industries: RawDocument[];
}

export const SEARCH_KIND_LABELS: Record<SearchItemKind, string> = {
  page: "Page",
  "case-study": "Case study",
  post: "Blog",
  podcast: "Podcast",
  benchmark: "Benchmarks",
};

// Fixed URLs, like `resolveUrl`: a listing page's path is not its slug.
const LISTING_PATHS: Record<string, string> = {
  "blog-listing-page": "/blog",
  "case-studies-listing-page": "/case-studies",
  "podcast-listing-page": "/podcast",
  "benchmarks-listing-page": "/benchmarks",
};

const NOT_FOUND_SLUGS = new Set(["404", "/404"]);

const pagePath = (slug: string): string => {
  const clean = slug.replace(/^\/+|\/+$/g, "");

  return clean && clean !== "index" ? `/${clean}` : "/";
};

const toItem = (
  kind: SearchItemKind,
  document: Omit<RawDocument, "slug">,
  path: string,
  title: string,
): SearchIndexItem => ({
  id: document._id,
  kind,
  title,
  badge: document.badge?.trim() || null,
  path,
  keywords: [path, document.description, document.badge]
    .filter(Boolean)
    .join(" ")
    .toLowerCase(),
});

const routed = (
  kind: SearchItemKind,
  prefix: string,
  documents: RawDocument[],
): SearchIndexItem[] =>
  documents.flatMap((document) =>
    document.title?.trim() && document.slug
      ? [toItem(kind, document, `${prefix}/${document.slug}`, document.title.trim())]
      : [],
  );

export const buildSearchIndex = (raw: RawSearchIndex): SearchIndexItem[] => [
  ...raw.pages.flatMap((page) => {
    if (!page.slug || NOT_FOUND_SLUGS.has(page.slug)) return [];

    const path = pagePath(page.slug);
    const title = page.title?.trim() || (path === "/" ? "Home" : "");

    return title ? [toItem("page", page, path, title)] : [];
  }),
  ...raw.listings.flatMap((listing) => {
    const path = LISTING_PATHS[listing._type];

    return path && listing.title?.trim()
      ? [toItem("page", listing, path, listing.title.trim())]
      : [];
  }),
  ...routed("case-study", "/case-studies", raw.caseStudies),
  ...routed("post", "/blog", raw.posts),
  ...routed("podcast", "/podcast", raw.episodes),
  ...routed("benchmark", "/benchmarks", raw.industries),
];

const SCORES = {
  titleExact: 120,
  titlePrefix: 75,
  titlePhrase: 45,
  tokenTitlePrefix: 32,
  tokenTitle: 22,
  tokenBadge: 14,
  tokenKeyword: 6,
} as const;

// Breaks a tie between equal matches: a page before a case study before an article.
const KIND_PRIORITY: Record<SearchItemKind, number> = {
  page: 4,
  "case-study": 3,
  post: 2,
  podcast: 1,
  benchmark: 1,
};

const MIN_TOKEN_LENGTH = 2;
// Long queries read like questions: most words must match, not every one.
const LONG_QUERY_TOKENS = 3;
const LONG_QUERY_SHARE = 0.6;

const tokensOf = (query: string): string[] =>
  query
    .replace(/[^\p{L}\p{N}\s/-]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length >= MIN_TOKEN_LENGTH);

const scoreItem = (item: SearchIndexItem, query: string, tokens: string[]): number => {
  const title = item.title.toLowerCase();
  const badge = `${item.badge ?? ""} ${SEARCH_KIND_LABELS[item.kind]}`.toLowerCase();

  let score = 0;
  let matched = 0;

  if (title === query) score += SCORES.titleExact;
  else if (title.startsWith(query)) score += SCORES.titlePrefix;
  else if (title.includes(query)) score += SCORES.titlePhrase;

  for (const token of tokens) {
    if (title.startsWith(token)) score += SCORES.tokenTitlePrefix;
    else if (title.includes(token)) score += SCORES.tokenTitle;
    else if (badge.includes(token)) score += SCORES.tokenBadge;
    else if (item.keywords.includes(token)) score += SCORES.tokenKeyword;
    else continue;

    matched += 1;
  }

  const required =
    tokens.length < LONG_QUERY_TOKENS
      ? tokens.length
      : Math.ceil(tokens.length * LONG_QUERY_SHARE);

  return matched >= required && score > 0 ? score + KIND_PRIORITY[item.kind] : 0;
};

export const filterSearchIndex = (
  items: SearchIndexItem[],
  rawQuery: string,
  limit: number,
): SearchIndexItem[] => {
  const query = rawQuery.trim().toLowerCase();
  const tokens = tokensOf(query);
  if (tokens.length === 0) return [];

  return items
    .map((item) => ({ item, score: scoreItem(item, query, tokens) }))
    .filter(({ score }) => score > 0)
    .sort(
      (first, second) =>
        second.score - first.score || first.item.title.localeCompare(second.item.title),
    )
    .slice(0, limit)
    .map(({ item }) => item);
};
