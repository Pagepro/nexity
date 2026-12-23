import { createHash } from "node:crypto";

// Keep offsets into the observed page. Unmatched text from a CMS export stays out of the report.
export function matchFields(page, doc) {
  if (!doc || !page.content) return [];
  const matches = [];
  function record(path, value) {
    if (typeof value !== "string") return;
    const text = value.replace(/\s+/g, " ").trim();
    if (!text) return;
    const start = page.content.indexOf(text);
    if (start < 0 || start !== page.content.lastIndexOf(text)) return;
    matches.push({ path, start, end: start + text.length });
  }
  const itemPath = (path, item, i) =>
    path + (/^[\w-]+$/.test(item?._key || "") ? '[_key=="' + item._key + '"]' : "[" + i + "]");
  function blocks(path, items) {
    if (!Array.isArray(items)) return;
    items.forEach((block, i) => {
      if (block?._type !== "block" || !Array.isArray(block.children)) return;
      if (!block.children.every((span) => span?._type === "span" && typeof span.text === "string")) return;
      record(itemPath(path, block, i), block.children.map((span) => span.text).join(""));
    });
  }
  if (["post", "case-study", "podcast-episode"].includes(doc._type)) record("metadata.title", doc.metadata?.title);
  for (const key of ["summary", "excerpt"]) record(key, doc[key]);
  for (const key of ["body", "showNotes", "transcript", "content"]) blocks(key, doc[key]);
  if (Array.isArray(doc.sections))
    doc.sections.forEach((section, i) => blocks(itemPath("sections", section, i) + ".content", section?.content));
  return matches;
}

const sourceName = (doc) => `Sanity · ${doc.type} (${doc.id})`;

function editLocations(run, page) {
  const { doc } = page;
  const editor = (location) => ({ owner: "Editor", location });
  if (!run.nexity || !doc?.id || doc.collisions?.length)
    return {
      title: editor("Page SEO settings · title"),
      description: editor("Page SEO settings · meta description"),
      heading: editor("Page content · matching heading"),
      body: editor("Page content · matching passage"),
    };

  const source = sourceName(doc);
  const detail = ["post", "case-study", "podcast-episode"].includes(doc.type);
  const fields =
    doc.type === "podcast-episode"
      ? "summary, showNotes or transcript"
      : detail
        ? "excerpt or body"
        : doc.type === "page"
          ? "sections or shared content"
          : "content or sections";
  const locate = (field) => editor(`${source} · ${field}`);
  return {
    title: locate("metadata.seoTitle"),
    description: locate("metadata.description"),
    heading: locate(detail ? "H1 → metadata.title, other headings → check " + fields : "check " + fields),
    body: locate("check " + fields + " for the quoted text"),
  };
}

function fingerprint(fields) {
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}

export function reviewInput(run, page, query = "") {
  if (!run.pageOnly || run.offline || !page?.observed || !page.content?.trim()) return null;
  const fields = {
    url: page.url,
    query: query.trim(),
    queries: [...new Set(page.search?.queries || [])],
    title: page.title || "",
    description: page.description || "",
    headings: page.headings.map(({ level, text }) => ({ level, text })),
    content: page.content,
    locations: editLocations(run, page),
    ...(run.nexity &&
      page.doc?.id &&
      !page.doc.collisions?.length &&
      page.fieldMatches?.length && {
        fieldMatches: page.fieldMatches.map(({ start, end, path }) => ({
          start,
          end,
          location: sourceName(page.doc) + " · " + path,
        })),
      }),
  };
  return { ...fields, fingerprint: fingerprint(fields) };
}

function assert(ok, message) {
  if (!ok) throw new Error(`Editorial review: ${message}`);
}

function object(value, keys, path, optional = []) {
  assert(
    value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      keys.every((key) => Object.hasOwn(value, key)) &&
      Object.keys(value).every((key) => keys.includes(key) || optional.includes(key)),
    `${path} requires ${keys.join(", ")}. See references/editorial.md for the current format.`,
  );
}

function text(value, path, limit = 800, allowEmpty = false) {
  assert(
    typeof value === "string" && (allowEmpty || value.trim()) && value.length <= limit,
    `${path} must be ${allowEmpty ? "" : "non-empty "}text of up to ${limit} characters`,
  );
}

function list(value, path) {
  assert(Array.isArray(value) && value.length <= 3, `${path} must be an array of up to three items`);
}

function comparison(data, path) {
  object(data, ["columns", "rows"], path);
  const { columns, rows } = data;
  assert(Array.isArray(columns) && columns.length >= 2 && columns.length <= 4, path + " needs 2–4 columns");
  assert(Array.isArray(rows) && rows.length >= 2 && rows.length <= 6, path + " needs 2–6 rows");
  for (const row of [columns, ...rows]) {
    assert(Array.isArray(row) && row.length === columns.length, path + " has uneven rows");
    for (const cell of row) {
      text(cell, path + " cell", 240);
      assert(!/[\r\n|]/.test(cell), path + " cells cannot contain line breaks or pipes");
    }
  }
}

function technicalNotes(notes, findings) {
  const rules = new Set(findings.map((item) => item.rule));
  assert(Array.isArray(notes), "technical must be an array");
  for (const note of notes) {
    object(note, ["rule", "problem", "impact", "action", "verify"], "technical note");
    assert(rules.delete(note.rule), "technical notes need distinct rule IDs from this run");
    for (const key of ["problem", "impact", "action", "verify"])
      text(note[key], "technical." + key, key === "problem" ? 140 : 400);
  }
}

export function validateReview(review, input, findings = []) {
  assert(input, "no page text available");
  const { fingerprint: hash, ...fields } = input;
  object(review, ["url", "fingerprint", "intent", "quality", "fixes"], "root", [
    "language",
    "technical",
    "needsEvidence",
  ]);
  assert(
    review.url === input.url && review.fingerprint === hash && hash === fingerprint(fields),
    "URL or fingerprint mismatch. Use the current review-input.json.",
  );

  if (review.language !== undefined)
    assert(["en", "pl"].includes(review.language), "use en or pl for report labels");
  if (review.technical !== undefined) technicalNotes(review.technical, findings);
  if (review.needsEvidence !== undefined) text(review.needsEvidence, "needsEvidence");
  const headings = input.headings.map((item) => item.text);
  const passage = (quote) => quote.length >= 12 && input.content.includes(quote);
  const evidence = (quote, path) => {
    text(quote, path, 400);
    assert(
      [input.title, input.description, ...headings].includes(quote) || passage(quote),
      `${path} must quote a full title, description or heading, or at least 12 consecutive characters of content`,
    );
  };
  const { intent, quality, fixes } = review;
  object(intent, ["query", "source", "task", "fit", "quote", "reason"], "intent");
  text(intent.query, "intent.query", 300);
  if (input.query) {
    assert(intent.source === "user" && intent.query === input.query, "keep the user's exact target query");
  } else if (intent.source === "search-console") {
    assert(input.queries.includes(intent.query), "query is absent from the Search Console sample");
  } else assert(intent.source === "inferred", "use inferred for an unobserved query");
  assert(
    ["aligned", "partial", "mismatch"].includes(intent.fit),
    "intent.fit must be aligned, partial or mismatch",
  );
  text(intent.task, "intent.task");
  evidence(intent.quote, "intent.quote");
  text(intent.reason, "intent.reason");

  object(quality, ["assessment", "strengths", "gaps"], "quality");
  text(quality.assessment, "quality.assessment");
  for (const key of ["strengths", "gaps"]) {
    list(quality[key], key);
    for (const [i, item] of quality[key].entries()) {
      const path = `quality.${key}[${i}]`;
      object(item, ["quote", "reason"], path);
      evidence(item.quote, path + ".quote");
      text(item.reason, path + ".reason");
    }
  }
  assert(quality.strengths.length || quality.gaps.length, "cite at least one strength or gap");

  list(fixes, "fixes");
  assert(
    fixes.length || review.needsEvidence || (!quality.gaps.length && intent.fit === "aligned"),
    "include a proposed edit for the gap or state what evidence is missing",
  );
  const priorities = ["first", "next", "optional"];
  assert(fixes.filter((fix) => fix?.priority === "first").length <= 1, "choose at most one first priority");
  const seen = new Set();
  const edits = fixes.map((fix, i) => {
    const path = `fixes[${i}]`;
    object(
      fix,
      ["target", "action", "priority", "confidence", "problem", "impact", "before", "after", "verify"],
      path,
      ["evidence", "comparison"],
    );
    const { target, before, after } = fix;
    assert(
      typeof target === "string" && Object.hasOwn(input.locations, target),
      `${path}.target must be title, description, heading or body`,
    );
    text(fix.action, path + ".action", 90);
    assert(priorities.includes(fix.priority), path + ".priority must be first, next or optional");
    assert(
      ["observed", "hypothesis"].includes(fix.confidence),
      path + ".confidence must be observed or hypothesis",
    );
    text(fix.problem, path + ".problem", 400);
    text(fix.impact, path + ".impact", 300);
    assert(fix.problem.trim() !== fix.impact.trim(), path + " must explain a separate reader impact");
    if (fix.evidence !== undefined) {
      list(fix.evidence, path + ".evidence");
      for (const quote of fix.evidence) evidence(quote, path + ".evidence");
    }
    if (fix.comparison !== undefined) {
      assert(target === "body", path + ".comparison is only supported for body copy");
      comparison(fix.comparison, path + ".comparison");
    }
    text(before, path + ".before", 1600, true);
    text(after, path + ".after", 1600);
    text(fix.verify, path + ".verify");
    const matches =
      target === "body"
        ? passage(before)
        : target === "heading"
          ? before
            ? headings.includes(before)
            : !input.headings.some((h) => h.level === 1 && h.text)
          : before === input[target];
    assert(matches, `${path}.before does not match the page's ${target}`);
    assert(fix.comparison || before.trim() !== after.trim(), `${path} makes no change`);
    const key = JSON.stringify([target, before]);
    assert(!seen.has(key), `${path} repeats an earlier edit`);
    seen.add(key);
    const edit = { ...fix, ...input.locations[target] };
    if (before && input.fieldMatches && (target === "body" || target === "heading")) {
      const offset = input.content.indexOf(before);
      const fields = input.fieldMatches.filter(
        ({ start, end }) => offset >= start && offset + before.length <= end,
      );
      if (fields.length === 1 && offset === input.content.lastIndexOf(before)) edit.location = fields[0].location;
    }
    return edit;
  });
  edits.sort((a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority));
  return { ...review, language: review.language ?? "en", fixes: edits };
}
