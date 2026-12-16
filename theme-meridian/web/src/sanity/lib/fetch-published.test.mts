import assert from "node:assert/strict";
import test from "node:test";

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "testproject";
process.env.NEXT_PUBLIC_SANITY_DATASET = "test";

const { client } = await import("./client.ts");
const { fetchPublished } = await import("./fetch-published.ts");

test("a tag-cached read skips the API CDN", async (t) => {
  const fetch = t.mock.method(Object.getPrototypeOf(client), "fetch", async () => []);

  await fetchPublished({ query: "*[]", tags: ["page"] });

  const [, , options] = fetch.mock.calls[0].arguments as [
    string,
    object,
    { useCdn: boolean; next: { tags: string[] } },
  ];
  assert.equal(options.useCdn, false);
  assert.deepEqual(options.next.tags, ["sanity", "page"]);
});
