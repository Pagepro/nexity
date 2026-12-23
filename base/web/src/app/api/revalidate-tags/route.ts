import { revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";

import { readonlyToken } from "@/sanity/lib/env";
import { syncCacheTag } from "@/sanity/lib/tags";

// Without a token the CDN edge keeps even a `noStale` answer for 3 s (`s-maxage=3`), so a page
// rebuilt sooner could store the old value.
const EDGE_TTL_MS = readonlyToken ? 0 : 3_000;

const digest = (value: string) => createHash("sha256").update(value).digest();

const isSyncTags = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((tag) => typeof tag === "string" && tag !== "");

// Called by the `revalidate-tags` Sanity Function (`functions/revalidate-tags`).
export async function POST(req: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;

  if (!secret) {
    return new Response("Missing environment variable SANITY_REVALIDATE_SECRET", {
      status: 500,
    });
  }

  const authorization = req.headers.get("authorization") ?? "";

  if (!timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))) {
    console.warn("[revalidate-tags] 401 — check SANITY_REVALIDATE_SECRET");

    return new Response("Unauthorized", { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { syncTags?: unknown } | null;

  if (!isSyncTags(body?.syncTags)) {
    return new Response("Bad Request: syncTags must be an array of strings", {
      status: 400,
    });
  }

  if (EDGE_TTL_MS) await new Promise((resolve) => setTimeout(resolve, EDGE_TTL_MS));

  // `expire: 0`, not "max": with "max" the first visitor after a publish still gets the old page.
  for (const tag of body.syncTags) {
    revalidateTag(syncCacheTag(tag), { expire: 0 });
  }

  // oxlint-disable-next-line no-console
  console.log(`[revalidate-tags] → ${body.syncTags.join(", ")}`);

  return NextResponse.json({ revalidated: body.syncTags });
}
