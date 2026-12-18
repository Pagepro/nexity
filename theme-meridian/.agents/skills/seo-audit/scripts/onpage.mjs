const chars = (value) => [...(value || "").normalize("NFC")].length;
const genericText =
  /^(?:here|more|click here|read more|learn more|find out more|tutaj|więcej|kliknij tutaj|czytaj więcej|dowiedz się więcej)[.!…›»→\s]*$/iu;
const unnamed = (link) => !link.text && !link.labelHint;
const generic = (link) => link.region === "body" && genericText.test(link.text);

export function headingGaps(headings) {
  const gaps = new Map();
  let previous;
  for (const [i, h] of headings.entries()) {
    if (!h.text || (h.region && h.region !== "body")) continue;
    if (previous && h.level > previous.level + 1) gaps.set(i, `H${previous.level} → H${h.level}`);
    previous = h;
  }
  return gaps;
}

export function headingSignals(headings) {
  const jumps = Array.from(headingGaps(headings), ([i, jump]) => `${jump} “${headings[i].text}”`);
  return {
    jumps,
    headingCounts: [1, 2, 3, 4, 5, 6].map((level) => headings.filter((h) => h.level === level).length),
  };
}

export function pageSignals(page, origin) {
  const { headings = [], links = [], images = [], tags = [] } = page;
  const meta = (key) => tags.find((tag) => tag.name === key)?.value?.trim() || "";
  const openGraph = {
    title: meta("og:title"),
    description: meta("og:description"),
    image: meta("og:image"),
    type: meta("og:type"),
    url: meta("og:url"),
  };
  const internal = links.filter((link) => new URL(link.url).origin === origin).length;
  return {
    titleLength: chars(page.title),
    descriptionLength: chars(page.description),
    ...headingSignals(headings),
    links: {
      internal,
      external: links.length - internal,
      nofollow: links.filter((link) => link.nofollow).length,
      unnamed: links.filter(unnamed).length,
      generic: links.filter(generic).length,
    },
    images: {
      total: page.imageCount ?? images.length,
      missing: images.filter((img) => img.missing).length,
      empty: images.filter((img) => !img.missing).length,
    },
    openGraph,
    twitter: {
      card: meta("twitter:card"),
      title: meta("twitter:title") || openGraph.title,
      description: meta("twitter:description") || openGraph.description,
      image: meta("twitter:image") || meta("twitter:image:src") || openGraph.image,
    },
    schemaTypes: page.schema?.types ?? [],
  };
}

function sharing(test, page, { openGraph, twitter }, nexity) {
  const missing = ["title", "image", "type", "url"].filter((key) => !openGraph[key]).map((key) => "og:" + key);
  test(
    "sharing",
    missing.length,
    "review",
    "Incomplete Open Graph preview",
    "Missing or unusable " + missing.join(", "),
    "Editor",
    nexity
      ? "Check metadata.title and metadata.image, then the route’s Open Graph defaults."
      : "Provide a page-specific title, image, type and URL for sharing.",
    "Recheck the Open Graph tags in the response and preview the card.",
  );
  if (openGraph.url && page.canonical)
    test(
      "sharing-url",
      openGraph.url !== page.canonical,
      "review",
      "Open Graph and canonical URLs differ",
      openGraph.url + " vs " + page.canonical,
      "Developer",
      "Check whether the preview should point to the preferred page before changing either URL.",
      "Compare og:url with the canonical after deployment.",
    );
  const card = twitter.card.toLowerCase();
  const gaps = [];
  if (card && !["summary", "summary_large_image", "player", "app"].includes(card)) gaps.push("unknown card type");
  if (card.startsWith("summary")) {
    if (!twitter.title) gaps.push("title");
    if (!twitter.description) gaps.push("description");
    if (card === "summary_large_image" && !twitter.image) gaps.push("image");
  }
  if (
    !card &&
    page.tags.some((t) => t.name.startsWith("twitter:")) &&
    !(openGraph.type && openGraph.title && openGraph.description)
  )
    gaps.push("card type");
  test(
    "twitter-card",
    gaps.length,
    "review",
    "Check the X card",
    `twitter:card = ${twitter.card || "absent"} · check ${gaps.join(", ")}${card ? " after Open Graph fallback" : ""}`,
    "Editor",
    "Choose the intended card type. Reuse matching Open Graph fields or set the missing preview data explicitly.",
    "Preview the shared URL and verify the title, summary and image.",
  );
}

function articleChecks(test, page, nexity, signals) {
  if (page.schema.invalid) return;
  const articles = page.schema.articles ?? [];
  if (!nexity && page.schema.blocks) {
    test(
      "schema-types",
      !signals.schemaTypes.length,
      "review",
      "JSON-LD has no recognized top-level types",
      `${page.schema.blocks} JSON-LD blocks`,
      "Developer",
      "Check the intended entity types and @graph structure.",
      "Inspect the JSON-LD with a schema validator.",
    );
    if (!signals.schemaTypes.length) return;
  }
  if (!nexity && signals.openGraph.type === "article") {
    test(
      "schema-article",
      !articles.length,
      "review",
      "Check article markup",
      `og:type = article · JSON-LD types: ${signals.schemaTypes.join(", ") || "none"}`,
      "Developer",
      "Confirm this is an article. Check for other structured data formats before adding markup.",
      "Verify the article entity and its properties against the visible post.",
    );
  }
  if (!articles.length) return;
  const gaps = [...new Set(articles.flatMap((entry) => entry.missing))];
  test(
    "schema-article-fields",
    gaps.length,
    "review",
    "Check article details in JSON-LD",
    "Missing or empty on at least one article node: " + gaps.join(", "),
    "Developer",
    nexity
      ? "Check the published author, date and image and their mapping in web/src/lib/schema-org/route-graph.ts."
      : "Add only verifiable details from the post. These fields are recommendations.",
    "Compare the article node with the visible headline, author, publication date and image.",
  );
}

export function pageChecks(test, page, { origin, nexity }) {
  const signals = pageSignals(page, origin);
  sharing(test, page, signals, nexity);
  if (!page.noindex && !page.excluded && (!page.canonical || page.canonical === page.url)) {
    articleChecks(test, page, nexity, signals);
    // These are the Studio editor warnings, not search engine cutoffs.
    for (const [field, length, guide, path] of [
      ["title", signals.titleLength, 60, "metadata.seoTitle"],
      ["description", signals.descriptionLength, 160, "metadata.description"],
    ]) {
      if (!length || page.tags.filter((t) => t.name === field).length !== 1) continue;
      test(
        field + "-length",
        length > guide,
        "review",
        "Review the " + field + " length",
        `${length} characters · editorial guide ${guide}`,
        "Editor",
        (nexity ? `Review ${path}${field === "title" ? " with the automatic brand suffix" : ""}. ` : "") +
          "Lead with the distinguishing information. Shorten only if meaning would be lost in a narrow preview.",
        "Review the final text at different widths. Display length varies.",
      );
    }
  }
  if (page.words < 3 && !page.headings.some((h) => !h.srOnly && h.text)) return;
  const body = page.headings.filter((h) => h.region === "body");
  if (body.length) {
    test(
      "heading-order",
      signals.jumps.length,
      "review",
      "Heading levels skip a step",
      signals.jumps.slice(0, 4).join(" · "),
      "Editor",
      "Check which section each heading belongs to. Nest a subheading one level below its parent.",
      "Read the main heading outline again. Returning to a higher level is fine.",
    );
    test(
      "heading-empty",
      body.some((h) => !h.text),
      "review",
      "Headings without extracted text",
      body
        .filter((h) => !h.text)
        .slice(0, 4)
        .map((h) => "H" + h.level)
        .join(", "),
      "Editor",
      "Confirm each heading has an accessible name. Remove unused heading elements.",
      "Inspect the heading text and any accessible labels.",
    );
  }
  for (const [rule, label, filter, count, fix] of [
    [
      "link-unnamed",
      "Links without an apparent name",
      unnamed,
      signals.links.unnamed,
      "Check the accessible name. Add descriptive text, an image alt or a label where needed.",
    ],
    [
      "link-generic",
      "Generic link text in the page body",
      generic,
      signals.links.generic,
      "Use words that identify the destination if the surrounding sentence leaves it unclear.",
    ],
  ]) {
    test(
      rule,
      count,
      "review",
      label,
      count +
        " · " +
        page.links
          .filter(filter)
          .slice(0, 3)
          .map((link) => `${link.text || "(empty)"} → ${link.url}`)
          .join(" · "),
      "Editor",
      fix,
      "Check the updated links in context and in the page’s link list.",
    );
  }
}
