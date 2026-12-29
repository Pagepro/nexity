import { type QueryOptions, type QueryParams, type SanityClient } from "next-sanity";

import { GLOBAL_TAG, syncCacheTag } from "@/sanity/lib/tags";

const PUBLISHED_REVALIDATE = 3600 * 24 * 30;

// `noStale` is what makes the API CDN safe here: a plain CDN read can return the old value
// for about a minute after a publish, and the Next cache would keep it.
const CDN_READ = {
  perspective: "published",
  useCdn: true,
  cacheMode: "noStale",
} as const;

export interface PublishedRead {
  query: string;
  params?: Partial<QueryParams>;
  /** Cache tags; the first also names the read in Sanity's request log. */
  tags?: string[];
  next?: QueryOptions["next"];
}

// Two requests: Next needs the cache tags before the fetch, and Sanity returns the sync tags
// with the response. The first has no cache options on purpose: `no-store` would make a
// static route dynamic.
export const readPublished = async <T>(
  client: SanityClient,
  { query, params = {}, tags = [], next }: PublishedRead,
): Promise<T> => {
  const [tag] = tags;

  const { syncTags = [] } = await client.fetch(query, params, {
    ...CDN_READ,
    filterResponse: false,
    returnQuery: false,
    stega: false,
    tag: [tag, "sync-tags"].filter(Boolean).join("."),
  });

  return client.fetch<T>(query, params, {
    ...CDN_READ,
    tag,
    next: {
      revalidate: PUBLISHED_REVALIDATE,
      ...next,
      tags: [GLOBAL_TAG, ...tags, ...(next?.tags ?? []), ...syncTags.map(syncCacheTag)],
    },
  });
};
