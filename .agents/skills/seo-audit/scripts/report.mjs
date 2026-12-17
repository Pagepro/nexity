import { reportPage, reportTime } from "./nexity-report.mjs";
import { address } from "./http.mjs";
import { esc, plural, table } from "./report-html.mjs";
import { pageCss, copyEdits, editPriorities, editorial, pageDetails } from "./page-report.mjs";

export function grouped(findings) {
  const groups = new Map();
  for (const item of findings) {
    const key = JSON.stringify([item.rule, item.owner, item.severity, item.target, item.fix]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.values()];
}
const css = `
.brief-list a{display:flex;align-items:baseline;gap:12px;justify-content:space-between;text-decoration:none}
.brief-list a:hover strong{text-decoration:underline;text-underline-offset:4px}
.brief-list code,.id{color:var(--muted)}
.brief-list .index{font:400 18px/1.45 var(--heading);color:var(--faint)}
.brief-list .high{color:var(--destructive)}
.brief-list a:after{content:"↓";font:400 16px var(--sans);color:var(--muted)}
.brief-list code{display:block;margin-top:3px}
form{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:26px 0}
input[type=search]{flex:1;min-width:min(100%,210px)}
output{font-size:13px;color:var(--muted)}
details{border-top:1px solid var(--border);scroll-margin-top:72px}
summary{display:flex;align-items:center;gap:10px;list-style:none;padding:22px 0}
summary::-webkit-details-marker{display:none}
summary:after{content:"+";font:350 20px/1 var(--sans);color:var(--muted)}
details[open] summary:after{content:"−"}
summary .name{flex:1;font:400 23px/1.25 var(--heading);letter-spacing:-.02em}
summary .tag{text-transform:capitalize}
dl{margin:0;display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px 24px}
dt{font-size:13px;color:var(--muted);line-height:1.9}
dd{margin:0;max-width:68ch}
.id{display:block;margin:10px 0 30px}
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
  summary{display:grid;grid-template-columns:1fr auto auto;gap:8px}
  summary .name{grid-column:1/3;grid-row:1;font-size:21px}
  summary:after{grid-column:3;grid-row:1}
  summary .tag{justify-self:start}
  dl{display:block}dt:not(:first-child){margin-top:12px}
  .tablewrap{border:0;border-radius:0;overflow:visible}
  .tablewrap table,tbody,tr{display:block}
  thead{display:none}
  tr{padding:12px 14px;border:1px solid var(--border);border-radius:14px;margin-bottom:10px}
  .tablewrap tr td{display:grid;grid-template-columns:32% minmax(0,1fr);gap:10px;padding:4px 0;border:0;min-width:0;width:auto!important}
  td:before{content:attr(data-label);font-size:12px;color:var(--muted)}
}
@media print{form,summary:after{display:none}td{min-width:0!important}table{table-layout:fixed}summary{break-after:avoid}}
`;

const interaction = `
const filters = document.querySelector("form");
if (filters) {
  function filter(){
    const term = filters.elements.namedItem("term").value.trim().toLowerCase();
    const priority = filters.elements.namedItem("priority").value;
    let visible = 0;
    for (const group of document.querySelectorAll("[data-severity]")) {
      group.hidden = (priority && group.dataset.severity !== priority) || !group.textContent.toLowerCase().includes(term);
      if (!group.hidden) visible++;
    }
    filters.querySelector("output").textContent = visible + (visible === 1 ? " group" : " groups");
  }
  filters.addEventListener("submit", e => e.preventDefault());
  filters.addEventListener("input", filter);
  document.querySelectorAll('.brief-list a[href^="#issue-"]').forEach(a => a.addEventListener("click", () => {
    filters.reset();
    filter();
    document.getElementById(a.hash.slice(1)).open = true;
  }));
}
let collapsed = [];
addEventListener("beforeprint", () => {
    collapsed = document.querySelectorAll("details:not([open])");
    for (const group of collapsed) group.open = true;
  });
addEventListener("afterprint", () => { for (const group of collapsed) group.open = false; });
`;

function brief(groups, run) {
  const technical = groups.map(([item, ...others], i) => {
    const path = item.url.startsWith(run.origin + "/") ? item.url.slice(run.origin.length) : item.url;
    const evidence = item.evidence === "[]" ? "No value found" : String(item.evidence || "");
    const scope = run.signals
      ? "Technical"
      : path + (others.length ? " and " + plural(others.length, "other URL") : "");
    return {
      id: "issue-" + (i + 1),
      severity: item.severity,
      label: item.label,
      hint: scope + (evidence ? " · " + evidence : ""),
    };
  });
  const actions = [
    ...technical.filter((t) => t.severity !== "review"),
    ...editPriorities(run.editorial),
    ...technical.filter((t) => t.severity === "review"),
  ].slice(0, 3);
  const title = actions.length
    ? "What to check first"
    : !run.offline && !run.coverage.html
      ? "No HTML available to assess"
      : "No issues detected in the completed checks";
  const list = actions
    .map(({ id, severity, label, hint }, i) => {
      const short = hint.length > 110 ? hint.slice(0, 109) + "…" : hint;
      return `<li><span class="index ${esc(severity)}">0${i + 1}</span><a href="#${id}"><span><strong>${esc(label)}</strong><code>${esc(short)}</code></span></a></li>`;
    })
    .join("");
  const pending =
    run.review && !run.editorial
      ? '<p class="brief-lede">Technical results only. Search intent and content quality await an editorial review.</p>'
      : "";
  return `<div class="brief"><h2>${title}</h2>${pending}${list ? `<ol class="brief-list">${list}</ol>` : '<p class="brief-lede"><a href="#coverage">Review coverage and limitations</a> before drawing conclusions.</p>'}</div>`;
}

function findings(groups, run) {
  return `<section id="findings"><h2>${run.signals ? "Technical findings" : "Findings"}</h2>
  <form><input type="search" name="term" placeholder="Find an issue, URL or owner" aria-label="Filter findings">
  <select name="priority" aria-label="Priority"><option value="">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="review">Review</option></select>
  <output aria-live="polite">${plural(groups.length, "group")}</output></form>
  ${groups
    .map((items, i) => {
      const first = items[0];
      return `<details id="issue-${i + 1}" data-severity="${esc(first.severity)}"${i < 3 ? " open" : ""}>
      <summary><span class="name">${esc(first.label)}</span><span class="tag ${esc(first.severity)}">${esc(first.severity)}</span><span class="meta">${plural(items.length, "URL")}</span></summary>
      <dl><dt>Owner</dt><dd>${esc(first.owner)}</dd><dt>Next step</dt><dd>${esc(first.fix)}</dd><dt>Verify</dt><dd>${esc(first.verify)}</dd></dl>
      ${table(
        ["URL", "Evidence", "Document", "Route", run.searchCount && "Impressions", "Change"],
        items.map((f) => [
          f.url,
          f.evidence === "[]" ? "No value found" : f.evidence,
          f.document,
          f.route,
          f.impressions || null,
          f.state,
        ]),
      )}
      <code class="id">${esc(first.rule)}</code>
    </details>`;
    })
    .join("")}</section>`;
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
  return `<section id="coverage"><h2>Coverage</h2><div class="prose">
    <p>${esc(run.target)} · ${run.nexity ? "Nexity" : "Public site"}${run.offline ? " · Offline" : " · " + esc(run.environment)}</p>
    <p>${plural(c.discovered, "URL")} discovered · ${c.examined} examined · ${c.skipped} skipped · ${c.unavailable} unavailable</p>
    <p>${plural(run.documentCount, "Sanity document")} · ${plural(run.searchCount, "Search Console page")}</p>
    ${run.limits.length ? `<ul>${run.limits.map((note) => `<li>${esc(note)}</li>`).join("")}</ul>` : ""}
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
  return `<section id="pages"><h2>Pages and metadata</h2>
  ${table(
    ["URL", "Result", "Title", "Description source", "Canonical", "Depth"],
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
  const fixes = review?.fixes.length || 0;
  const linkCount = page?.linkChecks?.length || 0;
  const ledeHtml =
    page && address(page.url)
      ? `Single-page audit of <a href="${esc(page.url)}" target="_blank" rel="noopener noreferrer">${esc(page.headings.find((h) => h.level === 1 && h.text)?.text || page.title || page.url)}</a>.`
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
          groups.length === 1 ? "technical finding" : "technical findings",
          groups.length ? "findings" : "signals",
        ],
        [page.headings.length, page.headings.length === 1 ? "heading" : "headings", "outline"],
        [linkCount, linkCount === 1 ? "link tested" : "links tested", "destinations"],
        review
          ? [fixes, fixes === 1 ? "suggested edit" : "suggested edits", fixes ? "edits" : "quality"]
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
  return reportPage({
    skill: "seo-audit",
    title: `${brand} SEO audit`,
    meta: `Generated ${reportTime(run.date)} · ${mode}`,
    headHtml: `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`,
    ledeHtml,
    figures,
    css: css + (page ? pageCss : ""),
    nav: [
      [
        "Audit",
        [
          ["overview", "At a glance"],
          groups.length && ["findings", "Findings", groups.length],
          run.changes && ["changes", "Changes"],
        ].filter(Boolean),
      ],
      ...(review
        ? [
            [
              "Editorial review",
              [
                ["intent", "Search intent"],
                ["quality", "Content quality"],
                fixes && ["edits", "Suggested edits", fixes],
              ].filter(Boolean),
            ],
          ]
        : []),
      ...(page
        ? [
            [
              "Page checks",
              [
                ["signals", "Metadata"],
                ["outline", "Heading structure", page.headings.length],
                ["destinations", "Links", linkCount],
              ],
            ],
          ]
        : []),
      ["Scope", [["coverage", "Coverage"], run.model && ["sanity", "Sanity projection"]].filter(Boolean)],
      [
        "Evidence",
        [
          ["pages", "Pages and metadata", pages.length],
          run.preview && ["preview", "Preview sample", preview.length],
          run.skipped.length && ["skipped", "Skipped URLs", run.skipped.length],
        ].filter(Boolean),
      ],
    ],
    briefHtml: brief(groups, run),
    contentHtml: `${groups.length ? findings(groups, run) : ""}${run.changes ? changes(run) : ""}${editorial(review)}${pageDetails(run, page)}${coverage(run)}${evidence(run, pages, preview)}
      <p class="note">Technical signals describe this run. Actual Google indexing requires Search Console verification.</p>`,
    endHtml: `<script>${interaction}${fixes ? copyEdits : ""}</script>`,
  });
}
