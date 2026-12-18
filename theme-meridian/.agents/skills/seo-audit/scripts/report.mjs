import { reportControls } from "./report-controls.mjs";
import { assessmentHtml } from "./assessment.mjs";
import { siteHeadings, outlineCss } from "./heading-outline.mjs";
import { reportPage, reportTime } from "./nexity-report.mjs";
import { address } from "./http.mjs";
import { esc, plural, table } from "./report-html.mjs";
import { pageCss, editPriorities, editorial, suggestedEdits, pageDetails } from "./page-report.mjs";
import { findingPrompt, promptCss } from "./agent-prompt.mjs";

export function grouped(findings) {
  const groups = new Map();
  for (const item of findings) {
    const group = item.rule.startsWith("duplicate-") ? item.evidence : item.target;
    const key = JSON.stringify([item.rule, item.owner, item.severity, group, item.fix]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.values()];
}
export const css =
  promptCss +
  `

.rating{margin:24px 0 0;padding:24px 0 20px;display:grid;grid-template-columns:minmax(180px,27%) minmax(0,1fr);align-items:start;gap:12px 30px;border-block:1px solid var(--border)}
.rating .mark{display:flex;align-items:baseline;gap:6px;font:400 44px/1.1 var(--heading);letter-spacing:-.03em}
.rating .mark small{font:400 16px var(--sans);color:var(--muted)}
.rating .grade{display:block;color:var(--positive);font-size:16px;font-weight:500;margin-top:3px}
.rating.attention .grade{color:#ffbf88}.rating.critical .grade{color:var(--destructive)}.rating.unknown .grade{color:var(--muted)}
.rating .caption{color:var(--muted);font-size:13px;margin:0 0 4px}
.rating p{margin:0;max-width:60ch;font-size:16px;line-height:1.55}
.rating details{border:0;margin-top:11px}
.rating summary{font-size:13px;gap:10px;padding:0;color:var(--muted);width:fit-content}
.rating summary:hover{color:var(--fg)}.rating summary:after{font-size:16px}
.rating li{font-size:14px;padding:9px 0;border-top:1px solid var(--border)}
.rating ul{list-style:none;padding:0;margin:16px 0 8px}
.rating .note{font-size:13px;margin:12px 0 0}
.rating .points{display:inline-block;min-width:42px;font:400 14px var(--mono);color:var(--destructive)}
.masthead{padding-top:44px;display:flex;flex-direction:column}
.masthead .figures{order:1;margin-top:26px}.masthead .brief{order:2;margin-top:30px}
.page-source{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;margin:15px 0 20px;font-size:14px}
.source-url{min-width:0;overflow-wrap:anywhere}
.open-page,.see-outline{font-size:13px;color:var(--muted);white-space:nowrap;line-height:1.5}
.open-page:hover,.see-outline:hover{color:var(--fg)}
.page-source:not(.compact) .open-page{padding:6px 12px;border:1px solid var(--input);border-radius:8px;color:var(--fg);text-decoration:none}
.page-source:not(.compact) .open-page:hover{background:var(--secondary)}
.page-source.compact{font-size:inherit;margin:0;gap:4px 12px}
.edit>summary>span{min-width:0;overflow-wrap:anywhere}
.edit>summary .meta{display:block;margin-top:6px;overflow-wrap:anywhere}
.edit[open]>summary .meta{display:none}
.rating,.tree .node-text,#outline-page{overflow-wrap:anywhere}
.page-source.compact .source-url{flex-basis:100%}
.compact .open-page,.compact .see-outline{font-size:12px}
@media(max-width:1050px){.rating{grid-template-columns:1fr;gap:14px;padding:18px 0}.rating .grade{display:inline-block;margin-left:12px}.rating .mark{display:inline-flex;font-size:34px}.rating p{font-size:15px}.masthead{padding-top:30px}}
@media print{.rating{break-inside:avoid}.rating.attention .grade{color:#7a4917}.open-page,.see-outline{display:none}}

:root{--positive:#86dcb0;--positive-soft:rgba(106,196,151,.065);--positive-border:rgba(134,220,176,.3);--issue-soft:rgba(255,100,103,.045)}
.section-title{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px}
.section-title button,.tree-toolbar button,.show-more{min-height:36px}
.show-more{margin-top:14px}
.issue,.tag.medium{color:var(--destructive)}
.tag.medium{background:var(--destructive-soft)}
.finding .next-step{color:var(--positive)}
.finding .next-step{font-weight:500}
.brief-list .proposal .index{color:var(--positive)}
.brief .meta{display:flex;flex-wrap:wrap;gap:6px 20px}
.brief .meta a{color:var(--muted)}
.brief .meta a:hover{color:var(--fg)}
.brief-list li{padding-block:15px}
.brief-list .proposal a:after{color:var(--positive)}
.brief-list .proposal .impact b{color:var(--positive)}
.brief-list a:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid var(--fg);outline-offset:3px}
.tablewrap tr{scroll-margin-top:72px}
.finding>.tablewrap{margin-top:18px}
.finding[open]{padding-bottom:24px}
@media screen{
  .past-preview{display:none!important}
  .searching .tablewrap tr.past-preview{display:table-row!important}
  .searching .show-more{display:none}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
.brief-list a{display:flex;align-items:baseline;gap:12px;justify-content:space-between;text-decoration:none}
.brief-list a:hover strong{text-decoration:underline;text-underline-offset:4px}
.brief-list code{color:var(--muted)}
.brief-list .index{font:400 18px/1.45 var(--heading);color:var(--faint)}
.brief-list .high,.brief-list .medium{color:var(--destructive)}
.brief-list a:after{content:"↓";font:400 16px var(--sans);color:var(--muted)}
.brief-list code{display:block;margin-top:3px}
.brief-list .impact{display:block;color:var(--muted);font-size:14px;max-width:70ch;margin-top:4px}
.brief-list .impact b{color:var(--fg);font-weight:450}
#needs-evidence{scroll-margin-top:72px}
form{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:26px 0}
input[type=search]{flex:1;min-width:min(100%,210px)}
output{font-size:13px;color:var(--muted)}
details{border-top:1px solid var(--border);scroll-margin-top:72px}
summary{display:flex;align-items:center;gap:10px;list-style:none;padding:22px 0}
summary::-webkit-details-marker{display:none}
summary:after{content:"+";font:350 20px/1 var(--sans);color:var(--muted)}
details[open]>summary:after{content:"−"}
summary .name{flex:1;font:400 23px/1.25 var(--heading);letter-spacing:-.02em}
summary .tag{text-transform:capitalize}
dl{margin:0;display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px 24px}
dt{font-size:13px;color:var(--muted);line-height:1.9}
dd{margin:0;max-width:68ch}
.tablewrap{margin-top:22px}
th{white-space:normal}
td{min-width:100px}
td:first-child{min-width:155px}
#pages td:first-child{width:26%}
#pages td:nth-child(3){width:34%}
#pages td:last-child{min-width:54px}
#coverage ul{padding-inline-start:18px;color:var(--muted);font-size:14px}
#coverage li{margin:6px 0}
section:target h2,details:target .name{text-decoration:underline;text-decoration-color:var(--input);text-underline-offset:6px}
@media screen and (max-width:920px){
  .finding>summary{display:grid;grid-template-columns:auto 1fr auto;gap:8px}
  .finding>summary .name{grid-column:1/3;grid-row:1;font-size:21px}
  .finding>summary:after{grid-column:3;grid-row:1}
  .finding>summary .tag{justify-self:start}
  .searching .tablewrap tr.past-preview{display:block!important}
  .section-title button,.tree-toolbar button,.show-more{min-height:42px}
  .brief-list li{gap:4px;grid-template-columns:28px minmax(0,1fr)}
  dl{display:block}dt:not(:first-child){margin-top:12px}
  .tablewrap{border:0;border-radius:0;overflow:visible}
  .tablewrap table,tbody,tr{display:block}
  thead{display:none}
  tr{padding:12px 14px;border:1px solid var(--border);border-radius:14px;margin-bottom:10px}
  .tablewrap tr td{display:grid;grid-template-columns:32% minmax(0,1fr);gap:10px;padding:4px 0;border:0;min-width:0;width:auto!important}
  td:before{content:attr(data-label);font-size:12px;color:var(--muted)}
}
@media print{
  :root{--positive:#146341;--positive-soft:#f0faf3;--issue-soft:#fff4f4}
  form,summary:after,.show-more,[data-toggle-all]{display:none}
  .finding[hidden]{display:block!important}
  td{min-width:0!important}table{table-layout:fixed}summary{break-after:avoid}
}
`;

const noteFor = (run, item) => run.editorial?.technical?.find((note) => note.rule === item.rule);

export function priorities(groups, run) {
  const pl = run.editorial?.language === "pl";
  const technical = groups.map(([item, ...others], i) => {
    const note = noteFor(run, item);
    const path = item.url.startsWith(run.origin + "/") ? item.url.slice(run.origin.length) : item.url;
    const evidence = item.evidence === "[]" ? "No value found" : String(item.evidence || "");
    const scope = run.signals
      ? "Technical"
      : path + (others.length ? " and " + plural(others.length, "other URL") : "");
    return {
      id: "issue-" + (i + 1),
      urls: others.length + 1,
      severity: item.severity,
      label: note?.problem || item.label,
      hint: note?.impact || scope + (evidence ? " · " + evidence : ""),
      priority: note && (pl ? "Techniczne" : "Technical"),
    };
  });
  return [
    ...technical.filter((t) => t.severity !== "review"),
    ...editPriorities(run.editorial),
    ...(!run.editorial ? technical.filter((t) => t.severity === "review") : []),
  ].slice(0, 3);
}

function brief(groups, run) {
  const pl = run.editorial?.language === "pl";
  const actions = priorities(groups, run);
  const title = actions.length
    ? pl
      ? "Co warto zrobić"
      : "What to check first"
    : run.editorial
      ? pl
        ? "Brak pilnych zmian"
        : "No urgent changes"
      : !run.offline && !run.coverage.html
        ? "No HTML available to assess"
        : "No issues detected in the completed checks";
  const list = actions
    .map(({ id, severity, label, hint, priority }, i) => {
      const short = hint.length > 110 ? hint.slice(0, 109) + "…" : hint;
      const detail = priority
        ? `<span class="impact"><b>${esc(priority)}</b> · ${esc(hint)}</span>`
        : `<code>${esc(short)}</code>`;
      return `<li class="${severity ? "technical" : "proposal"}"><span class="index ${esc(severity)}">0${i + 1}</span><a href="#${id}"><span><strong>${esc(label)}</strong>${detail}</span></a></li>`;
    })
    .join("");
  const pending =
    run.review && !run.editorial
      ? '<p class="brief-lede">Technical results only. Search intent and content quality await an editorial review.</p>'
      : "";
  const links = [];
  if (run.editorial?.needsEvidence) links.push(["needs-evidence", pl ? "Brakujące dane" : "Missing evidence"]);
  const optional = run.editorial?.fixes.findIndex((fix) => fix.priority === "optional");
  if (optional >= 0) links.push(["edit-" + (optional + 1), pl ? "Zmiany opcjonalne" : "Optional edits"]);
  if (run.editorial && groups.some(([t]) => t.severity === "review"))
    links.push(["findings", pl ? "Uwagi techniczne" : "Technical checks to review"]);
  if (!list && !links.length)
    links.push(["coverage", pl ? "Zakres i ograniczenia" : "Review coverage and limitations"]);
  const secondary = links.map(([id, text]) => `<a href="#${id}">${text}</a>`).join("");
  return `<div class="brief"><h2>${title}</h2>${pending}${list ? `<ol class="brief-list">${list}</ol>` : ""}${secondary ? `<p class="meta">${secondary}</p>` : ""}</div>`;
}

export function findings(groups, run) {
  const pl = run.editorial?.language === "pl";
  const filter = pl
    ? `<form><input type="search" name="term" placeholder="Szukaj w wynikach" aria-label="Szukaj w wynikach">
  <select name="priority" aria-label="Priorytet"><option value="">Wszystkie priorytety</option><option value="high">Wysoki</option><option value="medium">Średni</option><option value="review">Do sprawdzenia</option></select>
  <output aria-live="polite">Widoczne grupy · ${groups.length}</output></form>`
    : `
  <form><input type="search" name="term" placeholder="Find an issue, URL or owner" aria-label="Filter findings">
  <select name="priority" aria-label="Priority"><option value="">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="review">Review</option></select>
  <output aria-live="polite">${plural(groups.length, "group")}</output></form>`;
  return `<section id="findings"><h2>${pl ? "Wyniki techniczne" : run.signals ? "Technical findings" : "Findings"}</h2>
  ${groups.length > 4 || groups.some((items) => items.length > 5) ? filter : ""}
  <div id="finding-list">
  ${groups
    .map((items, i) => {
      const first = items[0];
      const note = noteFor(run, first);
      const priority = pl
        ? { high: "Wysoki", medium: "Średni", review: "Do sprawdzenia" }[first.severity]
        : first.severity;
      const owner = pl
        ? { Editor: "Redakcja", Developer: "Programista" }[first.owner] || first.owner
        : first.owner;
      const headings = ["heading", "heading-empty", "heading-order"].includes(first.rule);
      return `<details class="finding" id="issue-${i + 1}" data-rule="${esc(first.rule)}" data-severity="${esc(first.severity)}"${i === 0 && first.severity !== "review" ? " open" : ""}>
      <summary><span class="name">${esc(note?.problem || first.label)}</span><span class="tag ${esc(first.severity)}">${esc(priority)}</span><span class="meta">${pl ? items.length + " URL" : plural(items.length, "URL")}</span></summary>
      <dl>
      ${note ? `<dt>${pl ? "Znaczenie" : "Impact"}</dt><dd>${esc(note.impact)}</dd>` : ""}
      <dt>${pl ? "Kto" : "Owner"}</dt><dd>${esc(owner)}</dd><dt class="next-step">${pl ? "Co zrobić" : "Next step"}</dt><dd>${esc(note?.action || first.fix)}</dd><dt>${pl ? "Jak sprawdzić" : "Verify"}</dt><dd>${esc(note?.verify || first.verify)}</dd></dl>
      ${findingPrompt("issue-" + (i + 1), items, note, pl)}
      ${table(
        pl
          ? ["URL", "Wynik pomiaru", "Dokument", "Ścieżka", run.searchCount && "Wyświetlenia", "Zmiana"]
          : ["URL", "Evidence", "Document", "Route", run.searchCount && "Impressions", "Change"],
        items.map((f) => [
          f.url,
          f.evidence === "[]" ? "No value found" : f.evidence,
          f.document,
          f.route,
          f.impressions || null,
          f.state,
        ]),
        { pl, source: { open: true, headings } },
      )}
    </details>`;
    })
    .join("")}</div></section>`;
}

function changes(run) {
  const count = (state) => [...run.changes, ...run.findings].filter((item) => item.state === state).length;
  return `<section id="changes"><h2>Changes since the last audit</h2>
  <p class="meta">Compared with ${esc(reportTime(run.since || "the previous run"))}</p>
  <p>${count("new")} new · ${count("persistent")} still open · ${count("fixed")} fixed · ${count("unverified")} unverified</p>
  ${
    run.changes.length
      ? table(
          ["Prior finding", "URL", "Target", "Result"],
          run.changes.map((item) => [item.label, item.url, item.target, item.state]),
        )
      : ""
  }</section>`;
}

function coverage(run) {
  const m = run.model;
  const c = run.coverage;
  const pl = run.editorial?.language === "pl";
  const summary = pl
    ? `<p>${esc(run.target)} · ${run.nexity ? "Nexity" : "Strona publiczna"}</p>
    <p>Wykryte adresy · ${c.discovered} · Sprawdzone · ${c.examined} · Pominięte · ${c.skipped} · Niedostępne · ${c.unavailable}</p>
    <p>Dokumenty Sanity · ${run.documentCount} · Strony z Search Console · ${run.searchCount}</p>`
    : `
    <p>${esc(run.target)} · ${run.nexity ? "Nexity" : "Public site"}${run.offline ? " · Offline" : " · " + esc(run.environment)}</p>
    <p>${plural(c.discovered, "URL")} discovered · ${c.examined} examined · ${c.skipped} skipped · ${c.unavailable} unavailable</p>
    <p>${plural(run.documentCount, "Sanity document")} · ${plural(run.searchCount, "Search Console page")}</p>`;
  const limit = (note) =>
    pl && note === "HTTP responses only. JavaScript rendering was not inspected."
      ? "Sprawdzono tylko odpowiedzi serwera, bez uruchamiania JavaScriptu."
      : note;
  return `<section id="coverage"><h2>${pl ? "Zakres audytu" : "Coverage"}</h2><div class="prose">
    ${summary}
    ${run.limits.length ? `<ul>${run.limits.map((note) => `<li>${esc(limit(note))}</li>`).join("")}</ul>` : ""}
  </div></section>
  ${
    m
      ? `<section id="sanity"><h2>Sanity projection</h2><div class="prose">
    <p><strong>${m.expectedInSitemap} of ${m.documents} reviewed documents</strong> meet the starter’s sitemap filter.</p>
    <p>Among those documents, ${m.excerpt} descriptions use excerpts, ${m.summary} use summaries and ${m.missingDescription} have no description source.</p>
    </div></section>`
      : ""
  }`;
}

function evidence(run, pages, preview) {
  const pl = run.editorial?.language === "pl";
  return `<section id="pages"><h2>${pl ? "Strony i metadane" : "Pages and metadata"}</h2>
  ${table(
    pl
      ? ["URL", "Wynik", "Tytuł", "Źródło opisu", "Canonical", "Głębokość"]
      : ["URL", "Result", "Title", "Description source", "Canonical", "Depth"],
    pages.map((p) => [
      p.url,
      run.offline
        ? p.doc?.noindex
          ? "CMS noindex"
          : p.doc
            ? "CMS"
            : "No document"
        : [p.status, p.error, p.noindex && "noindex", p.listed && "sitemap"].filter(Boolean).join(" · "),
      run.offline ? p.doc?.title : p.title,
      p.doc?.descriptionField || (p.description ? "HTML" : ""),
      run.offline ? p.doc?.canonical : p.canonical,
      p.depth,
    ]),
    { pl, source: { headings: !run.pageOnly && !run.offline } },
  )}</section>
  ${
    run.preview
      ? `<section id="preview"><h2>Preview sample</h2>${table(
          ["Path", "Preview", "Canonical"],
          preview.map((p) => [p.url, p.error || [p.status, p.noindex ? "noindex" : ""].join(" "), p.canonical]),
        )}</section>`
      : ""
  }
  ${
    run.skipped.length
      ? `<section id="skipped"><h2>Skipped URLs</h2>${table(
          ["URL", "Reason"],
          run.skipped.map((p) => [p.url, p.reason]),
        )}</section>`
      : ""
  }`;
}

export function report(run, pages) {
  const groups = grouped(run.findings);
  const c = run.coverage;
  const preview = pages.filter((p) => p.preview).map((p) => p.preview);
  const brand = pages.find((p) => p.doc?.brand)?.doc.brand || new URL(run.origin).host;
  const mode = run.offline ? "Sanity export" : run.pageOnly ? "Single page" : "Site crawl";
  const subject = `<a class="fact" href="#coverage">${esc(run.target.replace(/^https?:\/\//, "").replace(/\/$/, ""))}</a>`;
  const page = run.signals && pages[0];
  const review = run.editorial;
  const pl = review?.language === "pl";
  const hasIssues = groups.some(([f]) => f.severity !== "review");
  const editsFirst = review && !hasIssues;
  const fixes = review?.fixes.length || 0;
  const linkCount = page?.linkChecks?.length || 0;
  const ledeHtml =
    page && address(page.url)
      ? `${pl ? "Audyt podstrony" : "Single-page audit of"} <a href="${esc(page.url)}" target="_blank" rel="noopener noreferrer">${esc(page.headings.find((h) => h.level === 1 && h.text)?.text || page.title || page.url)}</a>.`
      : run.offline
        ? `Based on ${plural(run.documentCount, "published Sanity document")} for ${subject}. The live site and Google index were not checked.`
        : `${run.pageOnly ? "Single-page audit of" : "Site crawl starting at"} ${subject}. ${c.skipped + c.unavailable ? "Some URLs could not be assessed." : "Check Search Console to confirm Google indexing."}`;
  const issues = [
    groups.length,
    groups.length === 1 ? "issue group" : "issue groups",
    groups.length ? "findings" : "coverage",
  ];
  const figures = page
    ? [
        [
          groups.length,
          pl ? "Wyniki techniczne" : groups.length === 1 ? "technical finding" : "technical findings",
          groups.length ? "findings" : "signals",
        ],
        [page.headings.length, pl ? "Nagłówki" : page.headings.length === 1 ? "heading" : "headings", "outline"],
        [linkCount, pl ? "Sprawdzone linki" : linkCount === 1 ? "link tested" : "links tested", "destinations"],
        review
          ? [
              fixes,
              pl ? "Proponowane zmiany" : fixes === 1 ? "suggested edit" : "suggested edits",
              fixes ? "edits" : "quality",
            ]
          : [page.words, "words in page text", "signals"],
      ]
    : run.offline && run.model
      ? [
          [c.examined, c.examined === 1 ? "URL reviewed" : "URLs reviewed", "pages"],
          [run.model.expectedInSitemap, "expected in sitemap", "sanity"],
          issues,
          [
            run.model.missingDescription,
            run.model.missingDescription === 1 ? "missing description" : "missing descriptions",
            "sanity",
          ],
        ]
      : [
          [c.discovered, c.discovered === 1 ? "URL discovered" : "URLs discovered", "coverage"],
          [c.html, c.html === 1 ? "HTML response" : "HTML responses", "pages"],
          issues,
          [c.skipped + c.unavailable, "skipped or unavailable", run.skipped.length ? "skipped" : "coverage"],
        ];
  const outlines = !run.pageOnly && !run.offline && siteHeadings(pages, run.target);
  const proposals = suggestedEdits(review, editsFirst, page?.url);
  const issuesHtml = groups.length ? findings(groups, run) : "";
  const editLink = fixes && ["edits", pl ? "Proponowane zmiany" : "Suggested edits", fixes];
  return reportPage({
    skill: "seo-audit",
    lang: pl ? "pl" : "en",
    title: pl ? `Audyt SEO dla ${brand}` : `${brand} SEO audit`,
    meta: pl ? `${reportTime(run.date)} · Jedna podstrona` : `Generated ${reportTime(run.date)} · ${mode}`,
    headHtml: `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`,
    ledeHtml,
    figures,
    css: [
      css,
      page && pageCss,
      outlines && outlineCss,
      fixes && '.figures a[href="#edits"] .v{color:var(--positive)}',
      hasIssues && '.figures a[href="#findings"] .v{color:var(--destructive)}',
    ]
      .filter(Boolean)
      .join("\n"),
    nav: [
      [
        pl ? "Audyt" : "Audit",
        [
          ["overview", pl ? "Podsumowanie" : "At a glance"],
          editsFirst && editLink,
          groups.length && ["findings", pl ? "Wyniki techniczne" : "Findings", groups.length],
          !editsFirst && editLink,
          run.changes && ["changes", "Changes"],
          outlines && ["outline", "Page headings", outlines.count],
        ].filter(Boolean),
      ],
      ...(review
        ? [
            [
              pl ? "Ocena redakcyjna" : "Editorial review",
              [
                ["intent", pl ? "Intencja wyszukiwania" : "Search intent"],
                ["quality", pl ? "Jakość treści" : "Content quality"],
              ].filter(Boolean),
            ],
          ]
        : []),
      ...(page
        ? [
            [
              pl ? "Analiza strony" : "Page checks",
              [
                ["signals", pl ? "Metadane" : "Metadata"],
                ["outline", pl ? "Nagłówki" : "Heading structure", page.headings.length],
                ["destinations", pl ? "Linki" : "Links", linkCount],
              ],
            ],
          ]
        : []),
      [
        pl ? "Źródła" : "Scope",
        [["coverage", pl ? "Zakres audytu" : "Coverage"], run.model && ["sanity", "Sanity projection"]].filter(
          Boolean,
        ),
      ],
      [
        pl ? "Dane" : "Evidence",
        [
          ["pages", pl ? "Strony i metadane" : "Pages and metadata", pages.length],
          run.preview && ["preview", "Preview sample", preview.length],
          run.skipped.length && ["skipped", "Skipped URLs", run.skipped.length],
        ].filter(Boolean),
      ],
    ],
    briefHtml: assessmentHtml(run, pages, groups) + brief(groups, run),
    contentHtml: `${editsFirst ? proposals + issuesHtml : issuesHtml + proposals}${run.changes ? changes(run) : ""}${editorial(review, page?.url)}${pageDetails(run, page)}${outlines?.html || ""}${coverage(run)}${evidence(run, pages, preview)}
      <p class="note">${pl ? "Stan indeksowania w Google sprawdzisz w Search Console." : "Technical signals describe this run. Actual Google indexing requires Search Console verification."}</p>`,
    endHtml: `<script>(${reportControls.toString()})();</script>`,
  });
}
