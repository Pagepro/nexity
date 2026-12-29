import assert from "node:assert/strict";
import test from "node:test";
import {
  describeSiteStatus,
  locateRevision,
  readShownRevision,
} from "@meridian/studio/site-status";

const PUBLISHED = { _rev: "new", _updatedAt: "2026-01-01T12:00:00Z" };
const PUBLISHED_AT = Date.parse(PUBLISHED._updatedAt);

const page = (html: string, overrides = {}, metaName = "sanity-rev") =>
  readShownRevision({ ok: true, redirected: false, html, ...overrides }, metaName);

const labelFor = (shown: string | null | undefined, elapsedMs = 5_000) =>
  describeSiteStatus({
    published: PUBLISHED,
    shown,
    path: "/pricing",
    now: PUBLISHED_AT + elapsedMs,
  })?.label;

test("reads the revision the page shows", () => {
  assert.equal(page('<head><meta name="sanity-rev" content="abc"/></head>'), "abc");
  assert.equal(page("<html></html>"), undefined);
  assert.equal(page("<h1>Not found</h1>", { ok: false }), null);
});

test("the header, footer and site settings are looked up on the homepage", () => {
  const locate = (_type: string) => locateRevision({ _type }, () => undefined);
  const html =
    '<meta name="sanity-rev" content="page"/><meta name="sanity-rev-header" content="menu"/>';

  assert.deepEqual(locate("header"), { path: "/", metaName: "sanity-rev-header" });
  assert.deepEqual(locate("footer"), { path: "/", metaName: "sanity-rev-footer" });
  assert.deepEqual(locate("site"), { path: "/", metaName: "sanity-rev-site" });
  assert.equal(locate("testimonial").path, undefined);
  assert.equal(page(html), "page");
  assert.equal(page(html, {}, "sanity-rev-header"), "menu");
});

test("a redirected path says nothing about the document", () => {
  const html = '<meta name="sanity-rev" content="other"/>';

  assert.equal(page(html, { redirected: true }), undefined);
});

test("compares the page with the published revision", () => {
  assert.equal(labelFor("new"), "On the site");
  assert.equal(labelFor("old"), "Updating the site…");
  assert.equal(labelFor(null), "Updating the site…");
  assert.equal(labelFor("old", 600_000), "Not on the site yet");
  assert.equal(labelFor(undefined), undefined);
});
