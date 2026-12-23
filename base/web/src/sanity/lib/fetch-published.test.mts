import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "testproject";
process.env.NEXT_PUBLIC_SANITY_DATASET = "test";

const { client } = await import("./client.ts");
const { fetchPublished } = await import("./fetch-published.ts");

test("a published read uses the API CDN with noStale and carries the sync tags", async (t) => {
  const fetch = t.mock.method(
    Object.getPrototypeOf(client),
    "fetch",
    async (_query: string, _params: object, options: { filterResponse?: boolean }) =>
      options.filterResponse === false ? { result: [], syncTags: ["s1:abc"] } : [],
  );

  await fetchPublished({ query: "*[]", tags: ["page", "page:/"] });

  const [lookup, read] = fetch.mock.calls.map(
    ({ arguments: [, , options] }) =>
      options as unknown as {
        useCdn: boolean;
        cacheMode: string;
        cache?: string;
        next?: { tags: string[] };
      },
  );
  for (const options of [lookup, read]) {
    assert.equal(options.useCdn, true);
    assert.equal(options.cacheMode, "noStale");
    assert.equal(options.cache, undefined);
  }
  assert.equal(lookup.next, undefined);
  assert.deepEqual(read.next?.tags, ["sanity", "page", "page:/", "sanity:s1:abc"]);
});
