import { checkDestinations } from "./link-checks.mjs";
import { pageChecks } from "./onpage.mjs";

const tiers = { high: 0, medium: 1, review: 2 };
const failure = (page) =>
  page?.error === "redirect loop" ||
  page?.error === "redirect limit" ||
  [404, 410].includes(page?.status) ||
  page?.status >= 500;
const status = (page) =>
  [
    ...page.trail.map((hop) => hop.status + " " + hop.url),
    (page.error || page.status) + " " + (page.final || ""),
  ].join(" → ");
const comparable = (page) => page?.observed && page.url === page.final;
const tag = (page, name) => page.tags.filter((t) => t.name === name).map((t) => t.value);
const clean = (value) => value?.toLowerCase().replace(/\s+/g, " ").trim();
const id = (rule, url, subject = "") => JSON.stringify([rule, url, subject]);

function linkGraph(pages, root) {
  const edges = new Map(),
    depths = new Map([[root, 0]]);
  for (const page of pages) {
    if (!page.observed) continue;
    const outgoing = new Set(page.links.map((link) => link.url));
    edges.set(page.url, outgoing);
    if (page.final !== page.url) outgoing.add(page.final);
  }
  for (const [url, depth] of depths) {
    for (const link of edges.get(url) || []) if (!depths.has(link)) depths.set(link, depth + 1);
  }
  for (const page of pages) page.depth = depths.get(page.url) ?? null;
}

function shared(pages, field) {
  const byValue = new Map();
  for (const p of pages) {
    const value = clean(p[field]);
    if (value) {
      if (!byValue.has(value)) byValue.set(value, []);
      byValue.get(value).push(p.url);
    }
  }
  for (const urls of byValue.values()) urls.sort();
  return (p) => byValue.get(clean(p[field])) || [];
}

function siteChecks(
  site,
  { maps, robots, preview, llms },
  { pageOnly, nexity, origin },
  production,
  globallyBlocked,
) {
  if (robots && !robots.error && !pageOnly) {
    site(
      "crawl-root",
      globallyBlocked,
      production ? "high" : "review",
      "Googlebot is blocked at the site root",
      "Disallow: /",
      "Deployment",
      "Confirm the launch policy. Check robots.txt and the deployment indexing flag.",
      "Fetch robots.txt again and test the home page and each important route.",
    );
  }
  if (preview && !preview.robots.error) {
    site(
      "preview-crawl",
      nexity && preview.robots.root.allow,
      "medium",
      "Preview allows crawling at /",
      preview.origin + "/robots.txt",
      "Deployment",
      "Check the preview environment and hosting restrictions.",
      "Confirm the preview policy and the response headers on the preview host.",
    );
  }
  if (maps && !pageOnly) {
    for (const file of maps.files) {
      if (file.error && !file.status) continue;
      site(
        "sitemap-file",
        file.error,
        "medium",
        "Sitemap could not be read",
        file.url + " · " + file.error,
        "Developer",
        "Check the public XML route, the rewrite and the URL advertised by robots.txt.",
        "Read a valid urlset or sitemap index from the same address.",
        file.url,
      );
    }
    if (!maps.truncated && maps.files.every((f) => !f.error)) {
      site(
        "sitemap-origin",
        maps.outside,
        "review",
        "Sitemap contains URLs on other origins",
        maps.outside + " entries outside " + origin,
        "Deployment",
        "Check the preferred domain and NEXT_PUBLIC_BASE_URL on Nexity.",
        "Compare sitemap hosts with the canonical domain.",
      );
    }
  }
  if (llms && (!llms.error || llms.status)) {
    site(
      "llms",
      llms.error || !llms.entries.length,
      "review",
      "Machine-readable directory unavailable or empty",
      llms.error || "No Markdown links",
      "Developer",
      "Inspect the llms.txt route and published data.",
      "Read the directory and follow representative Markdown links.",
    );
  }
}

function documentChecks(test, { url, doc, important, excluded }, offline) {
  test(
    "route-collision",
    doc.collisions.length,
    "high",
    "Several documents map to this URL",
    [doc.id, ...doc.collisions].join(", "),
    "Sanity",
    "Check document slugs and reserved listing paths.",
    "Resolve this URL to exactly one published document.",
  );
  test(
    "self-override",
    doc.canonical === url && !doc.noindex,
    "review",
    "Self-canonical override removes a sitemap entry",
    "metadata.canonical = " + url,
    "Sanity",
    "Clear the override if the page should appear in the sitemap.",
    "Verify the default canonical and the sitemap after publishing.",
  );
  if (offline && !excluded) {
    test(
      "cms-exclusion",
      doc.noindex && important,
      "review",
      "Important URL excluded in Sanity",
      "metadata.noIndex = true",
      "Sanity",
      "Confirm intent before changing metadata.noIndex. The starter also omits its graph and sitemap entry.",
      "Recheck the export, then confirm production headers, HTML, JSON-LD and sitemap.",
    );
    if (!doc.noindex) {
      test(
        "cms-description",
        !doc.description,
        "review",
        "No description found in the supplied fields",
        "No applicable fallback",
        "Sanity",
        "Check the complete export and the page description.",
        "Confirm the final meta description in production.",
      );
    }
  }
  if (!excluded && !doc.noindex && doc.sectionCount !== null) {
    test(
      "empty-sections",
      doc.sectionCount === 0,
      "review",
      "Page has no local sections",
      "Published section count: " + doc.sectionCount,
      "Sanity",
      "Check global sections and incoming calls to action. If the page is empty, add content or redirect its links.",
      "Check the visible page and its main action, then review the next published export.",
    );
  }
}

function accessChecks(test, page, { nexity, pageOnly }, globallyBlocked, priority) {
  const { important, excluded, doc } = page;
  if (page.preview?.observed) {
    const v = page.preview;
    test(
      "preview-index",
      !v.noindex && v.google.allow,
      "high",
      "Preview page has no indexing restriction",
      v.url,
      "Deployment",
      "Check preview hosting rules and the preview environment.",
      "Fetch the preview again and confirm its intended restrictions.",
    );
    if (nexity && comparable(page))
      test(
        "preview-canonical",
        v.canonical !== page.canonical,
        "review",
        "Canonical differs between preview and production",
        (v.canonical || "missing") + " vs " + (page.canonical || "missing"),
        "Deployment",
        "Compare base URLs and canonical overrides.",
        "Confirm both builds target the intended public URL.",
      );
  }
  if (!excluded && (!globallyBlocked || pageOnly) && page.google) {
    test(
      "crawl",
      !page.google.allow && (important || page.listed),
      priority,
      "Googlebot cannot crawl a priority URL",
      "Disallow: " + page.google.pattern,
      "Deployment",
      "Confirm the exclusion in robots.txt. A blocked crawler may miss noindex.",
      "Match the final path against the Googlebot rules again.",
    );
  }
  if (failure(page) || page.observed) {
    if (important || page.listed || doc)
      test(
        "response",
        failure(page),
        priority,
        "Expected page failed to load",
        status(page),
        "Developer",
        "Check the published slug, route and redirects.",
        "Fetch the URL again and confirm the intended HTML response.",
      );
    if (page.listed)
      test(
        "map-redirect",
        page.trail.length && !failure(page),
        "medium",
        "Sitemap entry redirects",
        status(page),
        "Developer",
        "List the final public URL in the sitemap.",
        "Confirm a direct 200 response at the listed URL.",
      );
  }
}

function directiveChecks(test, page, { nexity, pageOnly }, maps, production, allNoindex, priority) {
  const { url, doc, important, excluded } = page;
  if (page.rendered)
    test(
      "dom",
      page.domNoindex !== page.http.noindex ||
        page.http.canonical !== page.canonical ||
        page.http.title !== page.title,
      "review",
      "HTML and rendered metadata differ",
      JSON.stringify({ html: page.http.tags, rendered: page.tags }),
      "Developer",
      "Check streaming metadata, hydration and client-side changes.",
      "Capture fresh HTTP and rendered HTML for this URL.",
    );
  if (pageOnly)
    test(
      "page-redirect",
      !!page.requested,
      "review",
      "Requested URL redirects",
      status(page),
      "Developer",
      "Confirm the redirect is intentional. The checks below use the final URL.",
      "Verify the original path and the final address.",
    );
  if ((maps?.complete || page.listed) && !pageOnly && nexity && doc && production) {
    const expected = !doc.noindex && !doc.canonicalSet;
    test(
      "map-membership",
      expected !== page.listed,
      "medium",
      "Sitemap and published document disagree",
      "listed=" + page.listed + ", noIndex=" + doc.noindex + ", canonical field=" + doc.canonicalSet,
      "Developer",
      "Check the published revision and web/src/app/sitemaps/all.xml/route.ts, then cache invalidation.",
      "Compare the public sitemap with the same published document.",
    );
  }
  if (!allNoindex && !excluded && (important || page.listed || !doc?.noindex)) {
    const header = page.robots && "X-Robots-Tag: " + page.robots;
    test(
      "noindex",
      page.noindex,
      production && (important || page.listed) ? priority : "review",
      "Check exclusion from search",
      [
        header,
        page.http?.noindex && "noindex in HTTP response",
        ...tag(page, "robots"),
        ...tag(page, "googlebot"),
        doc?.noindex && "metadata.noIndex = true",
      ]
        .filter(Boolean)
        .join(" · "),
      doc?.noindex ? "Sanity" : "Deployment",
      doc?.noindex
        ? "Confirm the intent of metadata.noIndex. It also suppresses JSON-LD and sitemap inclusion."
        : "Check HTTP headers, robots metadata and deployment policy. Confirm this URL should appear in search.",
      "Recheck the final headers and HTML for noindex, then confirm canonical and sitemap.",
    );
  }
  if (excluded || doc?.noindex)
    test(
      "exclusion-lost",
      !page.noindex,
      "high",
      "Expected exclusion missing",
      "No noindex in the response",
      "Developer",
      "Inspect the metadata projection, build and hosting headers.",
      "Verify the intended directive on the public URL.",
    );
}

function languageChecks(test, page, byUrl) {
  const alternates = new Map();
  for (const { code, url } of page.languages) {
    const language = clean(code);
    if (!alternates.has(language)) alternates.set(language, new Set());
    alternates.get(language).add(url);
  }
  for (const [language, urls] of alternates) {
    const targets = [...urls].map((url) => byUrl.get(url));
    const broken = targets.filter(
      (other) => failure(other) || (comparable(other) && !other.languages.some((l) => l.url === page.url)),
    );
    if (!broken.length && !targets.every(comparable)) continue;
    test(
      "language-return",
      broken.length,
      "medium",
      "Language alternate unreachable or missing a return link",
      language + " · " + broken.map(status).join(" · "),
      "Developer",
      "Review hreflang entries on both pages.",
      "Confirm reachable, reciprocal URLs.",
      broken[0]?.url,
      language,
    );
  }
}

function destinationChecks(test, page, byUrl, pageOnly) {
  const { url, doc } = page;
  if (!doc?.nofollow)
    test(
      "nofollow",
      page.nofollow,
      "review",
      "Page-wide nofollow directive",
      [page.robots, ...tag(page, "robots"), ...tag(page, "googlebot")].filter(Boolean).join(" · "),
      "Developer",
      "Confirm whether this page should discourage following every link.",
      "Check both robots headers and tags.",
    );
  const canonicals = tag(page, "canonical");
  test(
    "canonical",
    !page.canonical || new Set(canonicals).size > 1,
    "medium",
    "Canonical missing or inconsistent",
    JSON.stringify(canonicals),
    "Developer",
    "Resolve competing declarations and check the preferred URL.",
    "Verify a single consistent canonical destination in HTML and HTTP.",
  );
  if (doc)
    test(
      "cms-canonical",
      page.canonical && (doc.canonical || url) !== page.canonical,
      "medium",
      "Canonical differs from the published setting",
      (doc.canonical || url) + " vs " + page.canonical,
      "Developer",
      "Inspect metadata.canonical, METADATA_FRAGMENT and the deployment base URL.",
      "Check the canonical on this route again.",
    );
  if (page.listed)
    test(
      "map-canonical",
      page.canonical && page.canonical !== url,
      "medium",
      "Sitemap lists a non-canonical URL",
      page.canonical,
      "Developer",
      "Check which version belongs in the sitemap.",
      "Match the preferred URL to the public sitemap.",
    );
  const destination = byUrl.get(page.canonical);
  if (page.canonical !== url && (destination?.observed || failure(destination))) {
    test(
      "canonical-target",
      failure(destination) ||
        destination.trail.length ||
        destination.noindex ||
        !destination.google.allow ||
        (destination.canonical && destination.canonical !== page.canonical),
      "high",
      "Canonical points to an unsuitable destination",
      status(destination) +
        (destination.noindex ? " · noindex" : "") +
        (destination.canonical ? " · canonical " + destination.canonical : ""),
      "Developer",
      "Choose a direct, crawlable preferred URL.",
      "Fetch the target and confirm its directives and canonical.",
      page.canonical,
      "",
    );
  }
  languageChecks(test, page, byUrl);
  if (!pageOnly) {
    for (const link of page.links) {
      const to = byUrl.get(link.url);
      if (!to?.observed && !failure(to)) continue;
      test(
        "broken-link",
        failure(to),
        "medium",
        "Broken internal link",
        link.region + " · " + link.text + " → " + status(to),
        "Editor",
        "Update the link at its source. Check shared navigation and footer components first.",
        "Follow the link again and verify the destination.",
        link.url,
      );
    }
  }
}

function contentChecks(test, page, nexity, duplicates, complete) {
  const { doc } = page;
  const limited = page.words < 3 && !page.headings.some((h) => !h.srOnly && h.text);
  test(
    "render",
    limited,
    "review",
    "Very little content in the HTTP response",
    page.words + " words",
    "Developer",
    "Inspect the rendered DOM before diagnosing missing content.",
    "Compare the rendered page with the complete HTTP response.",
  );
  if (limited) return;
  for (const name of ["title", "description"]) {
    const values = tag(page, name);
    const field = name === "title" ? doc?.title : doc?.description;
    test(
      name,
      !page[name] || values.length !== 1,
      "medium",
      "Missing or repeated " + name,
      JSON.stringify(values),
      field ? "Developer" : "Editor",
      field
        ? "Check the route metadata builder and GROQ projection."
        : "Provide one page-specific " + name + " and check its fallback.",
      "Read the full response again and count the tags.",
    );
    if (doc && page[name] && field && (name !== "title" || doc.brand)) {
      test(
        "source-" + name,
        clean(field) !== clean(page[name]),
        "review",
        "Published " + name + " differs from the response",
        field + " → " + page[name],
        "Developer",
        "Compare the dataset, projection, metadata builder and deployed revision.",
        "Re-read both values after the next deployment.",
      );
    }
  }
  const h1 = page.headings.filter((h) => h.level === 1 && h.text);
  test(
    "heading",
    h1.length !== 1,
    "review",
    "Check the primary heading",
    h1.length + " non-empty H1 elements",
    "Developer",
    nexity
      ? "Inspect the first rendered heading in web/src/ui/sections/page-heading.ts and the page fallback."
      : "Check the main visible heading and heading hierarchy.",
    "Confirm a clear page heading in the rendered DOM.",
  );
  test(
    "language",
    !page.lang,
    "review",
    "Document language missing",
    "No lang on the html element",
    "Developer",
    "Set the document language for readers and assistive technology.",
    "Check html[lang] on this layout.",
  );
  test(
    "viewport",
    !tag(page, "viewport").length,
    "review",
    "Viewport declaration missing",
    "No viewport metadata",
    "Developer",
    "Verify the mobile layout and viewport configuration.",
    "Check the page at mobile width.",
  );
  const missing = page.images.filter((img) => img.missing);
  test(
    "alt",
    missing.length,
    "review",
    "Images without an alt attribute",
    missing.length + " · " + (missing[0]?.src || "see evidence"),
    "Editor",
    "Describe useful images. Keep empty alt text on decorative images.",
    "Inspect the rendered image attributes.",
  );
  for (const [field, group] of Object.entries(duplicates)) {
    const matches = group(page);
    if (!matches.length || (!complete && matches.length === 1)) continue;
    test(
      "duplicate-" + field,
      matches.length > 1,
      "review",
      "Repeated " + (field === "digest" ? "page text" : field),
      matches.slice(0, 4).join(" · "),
      "Editor",
      "Compare the pages and their search intent before differentiating or consolidating.",
      "Recheck the same set of canonical pages.",
    );
  }
}

function presentationChecks(test, page, { nexity, origin, pageOnly }, llms) {
  const { url } = page;
  const schema = page.schema;
  test(
    "schema-json",
    schema.invalid,
    "medium",
    "Invalid JSON-LD",
    schema.invalid + " invalid blocks or entries",
    "Developer",
    "Check serialization and escaping.",
    "Parse every JSON-LD block again.",
  );
  if (nexity && !schema.invalid) {
    const unresolved = schema.refs.filter((id) => id.startsWith(origin + "/") && !schema.ids.includes(id));
    test(
      "schema-graph",
      !schema.types.length || unresolved.length,
      "review",
      "Check structured data on this route",
      unresolved.length ? unresolved.join(", ") : "No typed nodes",
      "Developer",
      "Check structured data settings and web/src/lib/schema-org/route-graph.ts.",
      "Check local identifiers and visible content.",
    );
  }
  if (!pageOnly)
    test(
      "sharing",
      !tag(page, "og:title")[0] || !tag(page, "og:image")[0],
      "review",
      "Incomplete social preview",
      "Missing Open Graph title or image",
      "Editor",
      "Check the social title and share image fallback.",
      "Preview the card and image.",
    );
  if (page.image?.status)
    test(
      "social-image",
      page.image.status !== 200 || !page.image.type.startsWith("image/"),
      "review",
      "Social image did not return an image",
      status(page.image) + " " + page.image.type,
      "Developer",
      "Check the image URL or OG route.",
      "Confirm a successful image response.",
    );
  if (page.markdown) {
    if (page.markdown.every((m) => m.status))
      test(
        "markdown",
        page.markdown.some(
          (m) => m.status !== 200 || m.type !== "text/markdown" || !m.noindex || m.canonical !== url,
        ) ||
          tag(page, "markdown")[0] !== page.markdown[0].url ||
          !/\baccept\b/i.test(page.markdown[1].vary),
        "review",
        "Markdown alternate differs from the HTML contract",
        page.markdown.map((m) => status(m) + " " + m.type).join(" · "),
        "Developer",
        "Inspect content negotiation, the alternate and Markdown response headers.",
        "Test .md and Accept: text/markdown with canonical, Vary and noindex.",
      );
    if (llms && !llms.error)
      test(
        "directory",
        !llms.entries.includes(page.markdown[0].url),
        "review",
        "Markdown URL absent from llms.txt",
        page.markdown[0].url,
        "Developer",
        "Check the document type and the directory query.",
        "Read llms.txt and resolve the Markdown link.",
      );
  }
  const inspected = page.search?.inspection;
  if (inspected?.googleCanonical && page.canonical)
    test(
      "google-canonical",
      inspected.googleCanonical !== page.canonical,
      "review",
      "Google last reported a different canonical",
      inspected.googleCanonical + " · " + (inspected.lastCrawlTime || "date unknown"),
      "Search",
      "Compare crawl and deployment dates before changing canonical signals.",
      "Repeat URL Inspection after a fresh crawl.",
    );
}

function overlapChecks(at, indexable) {
  const queries = new Map();
  for (const page of indexable) {
    for (const query of new Set((page.search?.queries || []).map(clean))) {
      if (!queries.has(query)) queries.set(query, []);
      queries.get(query).push(page.url);
    }
  }
  for (const [query, urls] of queries) {
    if (urls.length < 2) continue;
    for (const url of urls)
      at(url)(
        "query-overlap",
        true,
        "review",
        "Several pages appear for the same query",
        query + " · " + urls.slice(0, 4).join(", "),
        "Search",
        "Compare intent, audience and trends. Two results may be appropriate.",
        "Review page-by-query data over matching date ranges.",
        query,
      );
  }
}

// Early audit snapshots used a group member or destination URL in these keys.
function baseline(findings) {
  const unique = new Map();
  for (const finding of findings) {
    const { rule, url, evidence } = finding;
    let { key, target } = finding;
    if (rule.startsWith("duplicate-")) {
      key = id(rule, url);
      target = "";
    } else if (rule === "canonical-target") {
      key = id(rule, url);
    } else if (rule === "language-return" && key === id(rule, url, target) && evidence) {
      key = id(rule, url, clean(evidence.split(" · ", 1)[0]));
    }
    if (!unique.has(key)) unique.set(key, { ...finding, key, target });
  }
  return unique;
}

function compare(previous, findings, checked, byUrl, complete) {
  const prior = baseline(previous.findings);
  for (const old of prior.values()) {
    const page = byUrl.get(old.url);
    if (!comparable(page) || page.noindex || (previous.hadRendered && !page.rendered)) continue;
    if (old.rule === "broken-link" && !page.links.some((l) => l.url === old.target) && page.words > 2)
      checked.add(old.key);
    if (old.rule === "canonical-target" && page.canonical === page.url) checked.add(old.key);
    if (old.rule === "query-overlap" && complete && page.search?.queries.some((q) => clean(q) === old.target)) {
      const peers = previous.findings.filter((f) => f.rule === old.rule && f.target === old.target);
      if (peers.every((p) => byUrl.get(p.url)?.search)) checked.add(old.key);
    }
  }
  const now = new Set(findings.map((f) => f.key));
  for (const item of findings) item.state = prior.has(item.key) ? "persistent" : "new";
  return [...prior.values()]
    .filter((item) => !now.has(item.key))
    .map(({ key, rule, url, target, label }) => ({
      key,
      rule,
      url,
      target,
      label,
      state: checked.has(key) && (!previous.hadRendered || byUrl.get(url)?.rendered) ? "fixed" : "unverified",
    }));
}

export function evaluate(data, config) {
  const { pages, maps, robots, llms } = data;
  const { offline, origin, nexity, pageOnly, environment, previous } = config;
  const root = origin + "/";
  const byUrl = new Map(pages.map((page) => [page.url, page]));
  const findings = [],
    checked = new Set();
  function at(url) {
    return (rule, problem, severity, label, evidence, owner, fix, verify, target = "", subject = target) => {
      const key = id(rule, url, subject);
      if (checked.has(key)) return;
      checked.add(key);
      if (!problem) return;
      const page = byUrl.get(url);
      findings.push({
        key,
        rule,
        url,
        target,
        severity,
        label,
        evidence,
        owner,
        fix,
        verify,
        impressions: page?.search?.impressions ?? 0,
        important: !!page?.important,
        document: page?.doc?.id,
        route: nexity ? page?.doc?.route : undefined,
      });
    };
  }
  const site = at(root);
  const production = environment === "production";
  const globallyBlocked = robots && !robots.error && !robots.root.allow && robots.root.pattern === "/";
  siteChecks(site, data, config, production, globallyBlocked);
  if (!offline && !pageOnly) linkGraph(pages, root);
  const indexable = pages.filter(
    (p) => comparable(p) && !p.noindex && !p.excluded && (!p.canonical || p.canonical === p.url),
  );
  const duplicates = Object.fromEntries(
    ["title", "description", "digest"].map((key) => [key, shared(indexable, key)]),
  );
  const complete =
    !pageOnly && data.coverage.skipped === 0 && pages.every((p) => p.observed || [404, 410].includes(p.status));
  const allNoindex =
    production &&
    !pageOnly &&
    indexable.length === 0 &&
    pages.filter((p) => comparable(p) && !p.excluded && !p.doc?.noindex).length >= 2 &&
    pages.filter((p) => comparable(p) && !p.excluded && !p.doc?.noindex).every((p) => p.noindex);
  if (production && !pageOnly && pages.filter(comparable).length >= 2 && (complete || allNoindex)) {
    site(
      "all-noindex",
      allNoindex,
      "high",
      "All sampled pages intended for search have noindex",
      pages.filter((p) => comparable(p) && p.noindex).length + " HTML responses with noindex",
      "Deployment",
      "Inspect shared headers, layout metadata and the environment before editing documents.",
      "Recheck the same routes after deployment. Keep intentional exclusions.",
    );
  }
  for (const page of pages) {
    const { url, doc, important, excluded } = page;
    const test = at(url);
    const priority = important || page.listed ? "high" : "medium";
    if (doc) documentChecks(test, page, offline);
    if (offline) continue;
    accessChecks(test, page, config, globallyBlocked, priority);
    if (!comparable(page)) continue;
    directiveChecks(test, page, config, maps, production, allNoindex, priority);
    if (pageOnly) {
      pageChecks(test, page, config);
      if (page.linkChecks) checkDestinations(test, page);
    }
    if (page.noindex) continue;
    destinationChecks(test, page, byUrl, pageOnly);
    if (excluded || (page.canonical && page.canonical !== url)) continue;
    if (!pageOnly && byUrl.get(root)?.observed) {
      test(
        "unreached",
        page.depth === null,
        "review",
        "No path from home in the sampled links",
        page.sources.join(", "),
        "Editor",
        "Check rendered navigation and pagination. Add a useful contextual link if appropriate.",
        "Repeat the crawl from home and inspect the incoming link.",
      );
    }
    contentChecks(test, page, nexity, duplicates, complete);
    presentationChecks(test, page, config, llms);
  }
  if (!pageOnly && !offline) overlapChecks(at, indexable);
  findings.sort(
    (a, b) =>
      tiers[a.severity] - tiers[b.severity] ||
      Number(b.important) - Number(a.important) ||
      b.impressions - a.impressions ||
      a.key.localeCompare(b.key),
  );
  const changes = previous && compare(previous, findings, checked, byUrl, complete);
  return { findings, changes };
}
