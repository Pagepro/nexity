export type SearchItemKind = "page" | "case-study" | "post" | "podcast" | "integration";

export interface SearchIndexItem {
  id: string;
  kind: SearchItemKind;
  title: string;
  subtitle?: string;
  badge?: string;
  path: string;
  keywords: string;
}

export const SEARCH_KIND_LABELS: Record<SearchItemKind, string> = {
  page: "Page",
  "case-study": "Case Study",
  post: "Blog",
  podcast: "Podcast",
  integration: "Integration",
};

const KIND_PRIORITY: Record<SearchItemKind, number> = {
  page: 5,
  integration: 4,
  "case-study": 3,
  post: 2,
  podcast: 1,
};

export const filterSearchIndex = (
  items: SearchIndexItem[],
  rawQuery: string,
  limit = 5,
): SearchIndexItem[] => {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return [];

  const tokens = normalized
    .replace(/[^a-z0-9\s/-]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2);

  if (!tokens.length) return [];

  const scored: Array<{ item: SearchIndexItem; score: number }> = [];

  for (const item of items) {
    const title = item.title.toLowerCase();
    const subtitle = (item.subtitle || "").toLowerCase();
    const badge = (item.badge || "").toLowerCase();
    const keywords = item.keywords.toLowerCase();
    const kindLabel = SEARCH_KIND_LABELS[item.kind].toLowerCase();
    const combined = `${title} ${subtitle} ${badge} ${kindLabel} ${keywords}`;

    let matchedTokens = 0;
    let score = 0;

    if (title === normalized) score += 120;
    else if (title.startsWith(normalized)) score += 75;
    else if (title.includes(normalized)) score += 45;

    for (const token of tokens) {
      if (!combined.includes(token)) continue;
      matchedTokens += 1;

      if (title.startsWith(token)) score += 32;
      else if (title.includes(token)) score += 22;
      else if (badge.includes(token) || kindLabel.includes(token)) score += 14;
      else if (subtitle.includes(token)) score += 10;
      else score += 6;
    }

    const requiredMatches =
      tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.6);
    if (matchedTokens >= requiredMatches && score > 0) {
      scored.push({
        item,
        score: score + KIND_PRIORITY[item.kind],
      });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, limit)
    .map((entry) => entry.item);
};
