import { isPasswordProtected, passwordChallenge } from "@/lib/authentication";
import { buildSearchIndex } from "@/lib/search/search-index";
import { fetchPublished } from "@/sanity/lib/fetch-published";
import { SearchIndexQuery } from "@/sanity/lib/queries/search-index";
import { SANITY_TAGS } from "@/sanity/lib/tags";
import type { SearchIndexQueryResult } from "@/types/sanity.types";

// Behind the site password a shared cache would hand the index to anyone.
const CACHE_CONTROL = isPasswordProtected
  ? "private, no-store"
  : "public, s-maxage=300, stale-while-revalidate=3600";

// Titles and paths of published pages: what the sitemap already lists. The header search
// loads it once and filters it in the browser, so typing costs no request.
export async function GET(request: Request) {
  const challenge = passwordChallenge(request);
  if (challenge) return challenge;

  try {
    const raw = await fetchPublished<SearchIndexQueryResult>({
      query: SearchIndexQuery,
      tags: [
        SANITY_TAGS.page,
        SANITY_TAGS.post,
        SANITY_TAGS["case-study"],
        SANITY_TAGS["podcast-episode"],
        SANITY_TAGS["blog-listing-page"],
        SANITY_TAGS["case-studies-listing-page"],
        SANITY_TAGS["podcast-listing-page"],
        SANITY_TAGS["benchmarks-listing-page"],
        SANITY_TAGS.industry,
      ],
    });

    return Response.json(
      { items: buildSearchIndex(raw) },
      { headers: { "Cache-Control": CACHE_CONTROL } },
    );
  } catch (error) {
    console.error("Search index read failed:", error);

    return Response.json({ items: [] }, { status: 500 });
  }
}
