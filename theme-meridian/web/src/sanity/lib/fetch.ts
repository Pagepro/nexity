"use server";

import { type QueryOptions, type QueryParams } from "next-sanity";
import { defineLive } from "next-sanity/live";
import { draftMode } from "next/headers";

import { client, previewClient } from "@/sanity/lib/client";
import { readPublished } from "@/sanity/lib/read-published";
import { requestTagFor } from "@/sanity/lib/tags";
import { token } from "@/sanity/lib/token";

// Editor-only: the Live Content API bills against api.sanity.io and opens a browser
// SSE stream, so it must run only in draft mode, never for public traffic.
export const { SanityLive } = defineLive({
  client: previewClient,
  serverToken: token,
  browserToken: token,
});

// Preview (uncached `drafts` perspective) must be driven ONLY by draft mode —
// never by `dev`, or every local render hits the billed, uncached API.
const isPreview = async () => (await draftMode()).isEnabled;

export async function fetchSanity<T = unknown>({
  query,
  params = {},
  tags,
  next,
}: {
  query: string;
  params?: Partial<QueryParams>;
  tags?: string[];
  next?: QueryOptions["next"];
}): Promise<T> {
  const preview = await isPreview();

  // No sync tags in draft mode: its fetches skip the Data Cache and `<SanityLive includeDrafts>`
  // refreshes the page.
  if (preview) {
    return previewClient.fetch<T>(query, params, {
      perspective: "drafts",
      stega: true,
      token,
      useCdn: false,
      tag: requestTagFor(tags),
    });
  }

  return readPublished<T>(client, { query, params, tags, next });
}
