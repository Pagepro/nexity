import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { collectSourcePaths } from "./sources";

describe("collectSourcePaths", () => {
  it("collects the page behind each tool result once, in order", () => {
    assert.deepEqual(
      collectSourcePaths([
        { sourcePath: "/pricing", plans: [] },
        {
          caseStudies: [{ path: "/case-studies/finmo" }, { path: "/case-studies/other" }],
        },
        { facts: [{ sourcePath: "/enterprise" }, { sourcePath: null }] },
        { hits: [{ path: "/pricing" }, { path: "/blog/win-loss" }] },
      ]),
      ["/pricing", "/case-studies/finmo", "/enterprise", "/blog/win-loss"],
    );
  });

  it("drops anything that is not a site path", () => {
    assert.deepEqual(
      collectSourcePaths([
        { sourcePath: "https://evil.example" },
        { sourcePath: "//evil" },
        { sourcePath: "/ok" },
        { hits: [{ path: "javascript:alert(1)" }, { path: "/a?b=c" }] },
        null,
        "text",
      ]),
      ["/ok"],
    );
  });
});
