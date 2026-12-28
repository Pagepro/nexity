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

const postWithRetry = async (syncTags: string[]) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await postTags(syncTags);
    } catch (error) {
      console.error(
        `[revalidate] attempt ${attempt}/${ATTEMPTS}: ${String(error)} (${syncTags.join(", ")})`,
      );
      if (attempt === ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    }
  }
};

export const handler = syncTagInvalidateEventHandler(async ({ event, done }) => {
  const { syncTags } = event.data;

  try {
    await postWithRetry(syncTags);
  } finally {
    // Also after a failed purge: Sanity holds live events back until it is called.
    const response = await done(syncTags);
    if (!response.ok) console.error(`[revalidate] done: HTTP ${response.status}`);
  }
});
