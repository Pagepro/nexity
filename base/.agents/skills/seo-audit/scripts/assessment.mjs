import { createHash } from "node:crypto";
import { esc } from "./report-html.mjs";

const areas = {
  access: ["Access and indexing", "Dostęp i indeksowanie"],
  links: ["Internal links", "Linki wewnętrzne"],
  metadata: ["Metadata", "Metadane"],
  structure: ["Page structure", "Struktura strony"],
  content: ["Search intent and content", "Intencja i treść"],
};
const grades = {
  strong: ["Strong", "Bardzo dobra"],
  good: ["Good", "Dobra"],
  attention: ["Needs attention", "Wymaga uwagi"],
  critical: ["Critical", "Stan krytyczny"],
  unknown: ["Not assessed", "Brak oceny"],
};

function impact(f, production) {
  if (f.severity === "review") return;
  // A sitemap listing alone cannot establish that a filter or archive should be searchable.
  if (["crawl", "noindex"].includes(f.rule) && !f.important) return;
  if (
    production &&
    (["all-noindex", "crawl-root"].includes(f.rule) ||
      (f.important && ["response", "noindex", "crawl"].includes(f.rule)))
  )
    return ["access", 60];
  const points = f.severity === "high" ? 25 : 10;
  if (f.rule === "broken-link") return ["links", f.important ? 25 : points];
  if (
    [
      "title",
      "description",
      "cms-description",
      "duplicate-title",
      "duplicate-description",
      "language-return",
    ].includes(f.rule)
  )
    return ["metadata", points];
  if (/^(schema-|render$|empty-sections$|viewport$|heading)/.test(f.rule)) return ["structure", points];
  if (f.rule === "duplicate-digest") return ["content", points];
  return ["access", points];
}

export function assess(run, pages) {
  const measured = pages.filter((p) => p.observed && (!p.final || p.url === p.final));
  if (run.offline || !measured.length) return { score: null, grade: "unknown", deductions: [] };
  const worst = new Map();
  const listed = new Set(measured.filter((p) => p.listed).map((p) => p.url));
  function record(area, points, source) {
    const current = worst.get(area);
    if (
      !current ||
      points > current.points ||
      (points === current.points && listed.has(source.url) && !listed.has(current.url))
    )
      worst.set(area, { area, points, ...source });
  }
  for (const f of run.findings) {
    const value = impact(f, run.environment === "production");
    if (value) record(...value, { rule: f.rule, url: f.url, target: f.target });
  }
  const review = run.editorial;
  if (review) {
    const { fit, source } = review.intent;
    if (fit !== "aligned")
      record("content", fit === "mismatch" && source !== "inferred" ? 25 : 10, { section: "intent" });
    const i = review.fixes.findIndex((f) => f.priority !== "optional" && f.confidence === "observed");
    if (i >= 0) record("content", 10, { section: "edit-" + (i + 1) });
    else if (review.quality.gaps.length) record("content", 10, { section: "quality" });
  }
  const deductions = [...worst.values()].sort((a, b) => b.points - a.points);
  const blocker = deductions.some((d) => d.points === 60);
  const score = Math.max(blocker ? 0 : 50, 100 - deductions.reduce((sum, d) => sum + d.points, 0));
  const grade = blocker ? "critical" : score < 80 ? "attention" : score < 100 ? "good" : "strong";
  const scope = createHash("sha256")
    .update(
      JSON.stringify([
        run.target,
        run.environment,
        run.pageOnly,
        run.nexity,
        run.hadRendered,
        run.linkLimit,
        review?.intent.query,
        review?.intent.source,
        run.key,
        run.exclude,
        run.skipped?.map((s) => s.url).sort(),
        pages.map((p) => [p.url, Boolean(p.observed), Boolean(p.rendered)]).sort(),
        pages
          .filter((p) => p.error)
          .map((p) => p.url)
          .sort(),
        run.pageOnly && pages[0].linkChecks?.map((l) => [l.url, Boolean(l.error)]).sort(),
      ]),
    )
    .digest("hex");
  return { version: 1, scope, score, grade, deductions, measured: measured.length };
}

export function assessmentHtml(run, pages, groups, summaryHtml) {
  const pl = run.editorial?.language === "pl";
  const t = (pair) => pair[pl ? 1 : 0];
  const { score, grade, deductions, measured, scope } = assess(run, pages);
  const previous = run.previousAssessment;
  const difference =
    run.changes &&
    !run.changes.some((c) => c.state === "unverified") &&
    previous?.version === 1 &&
    previous.scope === scope &&
    score !== null &&
    Number.isInteger(previous.score)
      ? score - previous.score
      : null;
  const reference = (d) => {
    if (d.section) {
      const fix = run.editorial.fixes.find((_, i) => d.section === "edit-" + (i + 1));
      return [
        d.section,
        fix?.action || (d.section === "intent" ? run.editorial.intent.reason : run.editorial.quality.assessment),
      ];
    }
    const group = groups.findIndex((items) =>
      items.some((f) => f.rule === d.rule && f.url === d.url && (f.target === d.target || !f.target)),
    );
    const f = groups[group]?.[0];
    const note = run.editorial?.technical?.find((n) => n.rule === d.rule);
    return [f ? "issue-" + (group + 1) : "coverage", note?.problem || f?.label || d.rule];
  };
  const rows = deductions.map((d) => {
    const [id, reason] = reference(d);
    const important =
      d.rule === "broken-link" && d.points === 25
        ? pl
          ? " · link z kluczowej strony"
          : " · link from a priority page"
        : "";
    return `<li><span class="points">−${d.points}</span><a href="#${id}">${t(areas[d.area])}</a> · ${esc(reason)}${important}</li>`;
  });
  const primary = deductions[0];
  function why() {
    if (score === null)
      return pl ? "Brak dostępnego HTML do oceny." : "No live HTML could be assessed. See the coverage limits.";
    if (summaryHtml) return summaryHtml;
    if (!primary)
      return pl
        ? "W zbadanym zakresie nie wykryto problemów obniżających ocenę."
        : "No confirmed issues reduced the score in the checks completed.";
    const [id, reason] = reference(primary);
    if (primary.section && run.editorial.intent.fit === "aligned" && primary.section !== "quality") {
      const sentence = run.editorial.intent.reason.split(/(?<=[.!?])\s+/)[0];
      return `${esc(sentence)} <a href="#${id}">${esc(reason)}</a>`;
    }
    return `${pl ? "Najważniejsze" : "Start here"} · <a href="#${id}">${esc(reason)}</a>`;
  }
  const page = pages[0];
  const context =
    run.pageOnly && run.editorial
      ? `<a href="#intent">${pl ? "Intencja wyszukiwania" : "Search intent"}</a> · ${esc(run.editorial.intent.query)}${run.editorial.intent.source === "inferred" ? (pl ? " (wnioskowana)" : " (inferred)") : ""}`
      : run.pageOnly
        ? "Content and intent were not assessed."
        : "This site score covers technical checks across the crawl. Editorial notes on individual pages are separate.";
  const evidence = run.pageOnly
    ? pl
      ? `Sprawdzono linki wewnętrzne · ${page?.linkChecks?.length ?? 0} z ${page?.linkCandidates ?? 0}`
      : `Internal links tested · ${page?.linkChecks?.length ?? 0} of ${page?.linkCandidates ?? 0} eligible`
    : `${measured} HTML pages · ${run.coverage.discovered} URLs discovered`;
  const delta =
    difference === null
      ? ""
      : `<a class="meta" href="#changes">${difference > 0 ? "+" : ""}${difference} ${pl ? "od poprzedniej oceny" : "since last audit"}</a>`;
  const rules = pl
    ? "Początek to 100 pkt. W każdym obszarze liczy się tylko największa strata. Drobna poprawka kosztuje 10 pkt, poważny problem 25, blokada kluczowej strony 60. Bez blokady minimum to 50. Uwagi do sprawdzenia i opcjonalne zmiany nie obniżają wyniku."
    : "Start at 100. Only the largest deduction per area counts. A local issue costs 10 points, a major issue 25 and a priority access blocker 60. Without a blocker the floor is 50. Review flags and optional edits cost no points.";
  const title =
    run.pageOnly && !run.editorial ? "Technical assessment" : pl ? "Ocena ogólna" : "Overall assessment";
  return `<div class="rating ${grade}"><div><div class="mark">${score === null ? "—" : score + "<small>/ 100</small>"}</div><span class="grade">${t(grades[grade])}</span>${delta}</div>
  <div><p class="caption">${title}</p><p>${why()}</p>
  ${
    score === null
      ? ""
      : `<details><summary>${pl ? "Skąd ta ocena?" : "Why this rating?"}</summary><p class="note">${context}</p>
  ${rows.length ? `<ul>${rows.join("")}</ul>` : ""}<p class="note">${rules}</p>
  <p class="note">100 ${t(grades.strong)} · 80–99 ${t(grades.good)} · 50–79 ${t(grades.attention)} · 0–49 ${t(grades.critical)}</p>
  <p class="note"><a href="#coverage">${evidence}</a>. ${pl ? "Ocena dotyczy wykonanych testów. Nie przewiduje pozycji w Google." : "Only completed checks count. This score does not predict Google rankings."}</p></details>`
  }</div></div>`;
}
