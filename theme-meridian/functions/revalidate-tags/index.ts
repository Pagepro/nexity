import { syncTagInvalidateEventHandler } from "@sanity/functions";

const ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 6_000;

const postTags = async (syncTags: string[]) => {
  const response = await fetch(process.env.REVALIDATE_URL!, {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.SANITY_REVALIDATE_SECRET}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ syncTags }),
    signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
};

// Sanity documents no retry for this function type, and a lost call leaves pages stale.
const postWithRetry = async (syncTags: string[]) => {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      await postTags(syncTags);

      return;
    } catch (error) {
      console.error(
        `[revalidate-tags] attempt ${attempt}/${ATTEMPTS}: ${(error as Error).message} (${syncTags.join(", ")})`,
      );
      if (attempt < ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
      }
    }
  }
};

export const handler = syncTagInvalidateEventHandler(async ({ event, done }) => {
  const { syncTags } = event.data;

  await postWithRetry(syncTags);

  // Always, even after a failed purge: Sanity holds live events back until it is called.
  const response = await done(syncTags);
  if (!response.ok) console.error(`[revalidate-tags] done: HTTP ${response.status}`);
});
