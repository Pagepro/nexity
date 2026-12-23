// node_modules/.pnpm/@sanity+functions@1.13.0_@aws-lite+client@0.24.3_@aws-lite+dynamodb@0.3.9_@aws-lite+lam_90f123595783c622ae8b3c01267e4fc0/node_modules/@sanity/functions/dist/definers.js
/**
* Defines a "sync tag invalidate event" function handler.
* Returns the handler function as-is, only providing the types and doing basic validation.
*
* @param handler - The event handler function to use.
* @returns The handler function, unmodified.
*/
function syncTagInvalidateEventHandler(handler) {
	if (typeof handler !== "function") throw new TypeError("`handler` must be a function");
	return handler;
}
// functions/revalidate-tags/index.ts
var ATTEMPTS = 3;
var ATTEMPT_TIMEOUT_MS = 6e3;
var postTags = async (syncTags) => {
	const response = await fetch(process.env.REVALIDATE_URL, {
		method: "POST",
		headers: {
			authorization: `Bearer ${process.env.SANITY_REVALIDATE_SECRET}`,
			"content-type": "application/json"
		},
		body: JSON.stringify({ syncTags }),
		signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)
	});
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
};
var postWithRetry = async (syncTags) => {
	for (let attempt = 1; attempt <= ATTEMPTS; attempt++) try {
		await postTags(syncTags);
		return;
	} catch (error) {
		console.error(`[revalidate-tags] attempt ${attempt}/${ATTEMPTS}: ${error.message} (${syncTags.join(", ")})`);
		if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, attempt * 1e3));
	}
};
var handler = syncTagInvalidateEventHandler(async ({ event, done }) => {
	const { syncTags } = event.data;
	await postWithRetry(syncTags);
	const response = await done(syncTags);
	if (!response.ok) console.error(`[revalidate-tags] done: HTTP ${response.status}`);
});
export { handler };

//# sourceMappingURL=index.js.map