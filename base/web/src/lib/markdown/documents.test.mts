import assert from "node:assert/strict";
import test from "node:test";

import {
  blogListingPageToMarkdown,
  frontmatter,
  pageToMarkdown,
  postToMarkdown,
} from "./documents.ts";
import { testContext } from "./test-context.ts";

const block = (text: string, style = "normal", key = text) => ({
  _type: "block",
  _key: key,
  style,
  markDefs: [],
  children: [{ _type: "span", _key: `${key}-span`, text, marks: [] }],
});

const META = {
  title: "SEO title",
  description: "A page.",
  url: "https://example.com/about",
};

type PageSections = Parameters<typeof pageToMarkdown>[0]["sections"];

test("frontmatter: quoted strings, ISO dates, empty fields left out", () => {
  assert.equal(
    frontmatter({
      title: 'Say "hi"',
      description: "",
      url: "https://example.com/x",
      published: "2026-05-22T10:00:00Z",
      updated: "not a date",
    }),
    '---\ntitle: "Say \\"hi\\""\nurl: https://example.com/x\npublished: 2026-05-22\n---',
  );
});

test("page: a hero headline becomes the # title and is not repeated", () => {
  const hero = {
    _type: "hero",
    _key: "h",
    pretitle: "Platform",
    content: [block("Ship faster", "section-heading-lg", "title"), block("Intro copy")],
    ctas: null,
  };
  const markdown = pageToMarkdown({
    meta: META,
    title: "About",
    sections: [hero] as unknown as PageSections,
    context: testContext,
  });
  assert.equal(
    markdown,
    '---\ntitle: "SEO title"\ndescription: "A page."\nurl: https://example.com/about\n---\n\n# Ship faster\n\n*Platform*\n\nIntro copy\n',
  );
});

test("page: without a hero, the page title is the # and section headings stay", () => {
  const text = {
    _type: "text-block",
    _key: "t",
    content: [block("Section", "section-heading-lg")],
    ctas: null,
  };
  const markdown = pageToMarkdown({
    meta: META,
    title: "About",
    sections: [text] as unknown as PageSections,
    context: testContext,
  });
  assert.ok(markdown.includes("# About\n\n## Section\n"), markdown);
});

test("page: no title anywhere falls back to the first headline, then to a placeholder", () => {
  const text = {
    _type: "text-block",
    _key: "t",
    content: [block("Pricing plans", "section-heading-lg")],
    ctas: null,
  };
  const withHeadline = pageToMarkdown({
    meta: { ...META, title: "" },
    title: null,
    sections: [text] as unknown as PageSections,
    context: testContext,
  });
  assert.ok(withHeadline.includes('title: "Pricing plans"'));
  assert.ok(withHeadline.includes("# Pricing plans\n"));
  assert.ok(!withHeadline.includes("## Pricing plans"));

  const empty = pageToMarkdown({
    meta: { ...META, title: "" },
    sections: [],
    context: testContext,
  });
  assert.ok(empty.includes("# Untitled page\n"));
});

test("page: a hidden first section does not take the title", () => {
  const hiddenHero = {
    _type: "hero",
    _key: "h",
    options: { hidden: true },
    content: [block("Hidden headline", "heading-1")],
  };
  const markdown = pageToMarkdown({
    meta: META,
    title: "About",
    sections: [hiddenHero] as unknown as PageSections,
    context: testContext,
  });
  assert.ok(markdown.includes("# About\n"));
  assert.ok(!markdown.includes("Hidden headline"));
});

test("post: meta line, excerpt, body, global sections around the body", () => {
  const post = {
    title: "Hello",
    publishedAt: "2026-09-12T08:00:00Z",
    author: { firstName: "Ada", lastName: "Lovelace" },
    excerpt: "Short.",
    coverImage: { alt: "Cover", image: null },
    body: [block("Body text")],
  };
  const globals = {
    before: [{ _type: "text-block", _key: "g1", content: [block("Before")], ctas: null }],
    after: [{ _type: "text-block", _key: "g2", content: [block("After")], ctas: null }],
  };
  const markdown = postToMarkdown({
    meta: META,
    document: post as never,
    globals: globals as never,
    context: testContext,
  });
  assert.ok(
    markdown.endsWith(
      "# Hello\n\n*Blog · September 12, 2026 · By Ada Lovelace*\n\nShort.\n\n[Image: Cover]\n\nBefore\n\nBody text\n\nAfter\n",
    ),
    markdown,
  );
});

test("blog listing: intro headline is the title, featured item, then every post", () => {
  const markdown = blogListingPageToMarkdown({
    meta: META,
    page: {
      title: "Blog",
      content: [block("The blog", "heading-2", "h"), block("Intro")],
    },
    featured: {
      _id: "f",
      title: "Featured post",
      slug: "featured",
      category: null,
      publishedAt: null,
      author: null,
      excerpt: null,
      coverImage: null,
    },
    sections: [
      {
        _type: "blog-listing",
        _key: "l",
        perPage: 6,
        posts: [
          {
            _id: "p",
            title: "Other",
            slug: "other",
            category: null,
            publishedAt: null,
            author: null,
            excerpt: null,
            coverImage: null,
          },
        ],
      },
    ] as never,
    context: testContext,
  });
  assert.ok(
    markdown.endsWith(
      "# The blog\n\nIntro\n\n## Featured\n\n- [Featured post](https://example.com/post/featured)\n\n## Latest articles\n\n- [Other](https://example.com/post/other)\n",
    ),
    markdown,
  );
});
