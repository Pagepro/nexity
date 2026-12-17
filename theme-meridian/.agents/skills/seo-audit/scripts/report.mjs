const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

const row = (cells) => "<tr>" + cells.map((cell) => "<td>" + esc(cell) + "</td>").join("") + "</tr>";
const table = (labels, rows) =>
  `<div class="scroll"><table><thead><tr>${labels.map((label) => "<th>" + esc(label) + "</th>").join("")}</tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div>`;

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
*{box-sizing:border-box}
body{margin:0;background:#f8f9f6;color:#172f2e;font:15px/1.53 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{width:min(1080px,93%);margin:38px auto 68px}
header,summary,.line,form{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,.line{justify-content:space-between}
header{border-bottom:2px solid #163b36;padding-bottom:15px}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(25px,4.4vw,47px);letter-spacing:-.035em;line-height:1.15;overflow-wrap:anywhere;margin:26px 0 10px}
h2{font-size:21px;letter-spacing:-.02em;margin:28px 0 12px}
h3{font-size:17px}
p{margin:6px 0;overflow-wrap:anywhere}
small,.meta{color:#536766;font-size:13px}
b{font-weight:650}
.overview{background:#143e37;color:#fff;padding:22px;border-radius:10px;margin:22px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(133px,1fr));gap:15px}
.overview b{display:block;font:500 32px/1.2 ui-monospace,monospace;letter-spacing:-.035em}
.overview span{color:#d8eae4;font-size:13px}
details{border-bottom:1px solid #cad6d0}
summary{cursor:pointer;padding:15px 0;list-style:none}
summary::-webkit-details-marker{display:none}
summary:after{content:"＋";font-size:18px}
details[open]>summary:after{content:"−"}
summary strong{flex:1;min-width:150px}
summary span{font-size:13px;color:#49615d}
.priority{font-size:12px;line-height:23px;padding:0 9px;border-radius:4px;background:#dfe8ee;color:#274866;text-transform:capitalize}
.high{background:#f9ddda;color:#91261d}
.medium{background:#faeac7;color:#714106}
.body{padding:0 0 16px}
.body p{max-width:85ch}
.scroll{overflow:auto;margin:14px 0 6px}
table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.45;text-align:left;background:#fff}
td,th{padding:10px;overflow-wrap:anywhere;vertical-align:top;border-bottom:1px solid #e0e6df;min-width:95px}
th{font-size:12px;background:#e7eee8}
td:first-child{min-width:150px}
form{margin:14px 0}
input,select{font:inherit;background:white;color:inherit;padding:9px 12px;border:1px solid #aebeb8;border-radius:6px;max-width:100%}
input{flex:1;min-width:155px}
.note{padding:14px 18px;background:#eaf0e9;border-left:3px solid #396f5e}
[hidden]{display:none}
@media(max-width:570px){main{margin-top:20px}.overview{grid-template-columns:1fr 1fr}.overview b{font-size:24px}summary{gap:7px}.owner{display:none}}
@media print{form{display:none}main{width:100%}details{break-inside:avoid}.scroll{overflow:visible}td,th{min-width:0!important}}
`;

const interaction = `
const filters = document.querySelector("form");
if (filters) {
  filters.addEventListener("submit", e => e.preventDefault());
  filters.addEventListener("input", () => {
    const term = filters.elements.namedItem("term").value.trim().toLowerCase();
    const priority = filters.elements.namedItem("priority").value;
    let visible = 0;
    for (const group of document.querySelectorAll("[data-severity]")) {
      group.hidden = (priority && group.dataset.severity !== priority) || !group.textContent.toLowerCase().includes(term);
      if (!group.hidden) visible++;
    }
    document.querySelector("output").textContent = visible + (visible === 1 ? " group" : " groups");
  });
}
`;

function detail(items, i) {
  const first = items[0];
  return `<details data-severity="${esc(first.severity)}" ${i < 3 ? "open" : ""}>
  <summary><b class="priority ${esc(first.severity)}">${esc(first.severity)}</b>
    <strong>${esc(first.label)}</strong><span class="owner">${esc(first.owner)}</span>
    <span>${items.length} URL${items.length === 1 ? "" : "s"}</span></summary>
  <div class="body">
    <p>${esc(first.fix)}</p><p><b>Verify</b> · ${esc(first.verify)}</p>
    ${table(
      ["URL", "Evidence", "Document or route", "Impressions", "Change"],
      items.map((f) => [
        f.url,
        f.evidence,
        [f.document, f.route].filter(Boolean).join(" · ") || "—",
        f.impressions || "—",
        f.state || "—",
      ]),
    )}
    <small>${esc(first.rule)}</small>
  </div></details>`;
}

export function report(run, pages) {
  const groups = grouped(run.findings);
  const c = run.coverage;
  const stats = [
    [c.discovered, "URLs discovered"],
    [run.offline ? c.examined : c.html, run.offline ? "URLs considered" : "HTML responses"],
    [groups.length, groups.length === 1 ? "Issue group" : "Issue groups"],
    [c.skipped + c.unavailable, "Skipped or unavailable"],
  ];
  const scope = run.offline ? "Offline · Sanity export only" : run.pageOnly ? "Single page" : "Site crawl";
  const inputs = [
    run.nexity ? "Nexity" : "Public site",
    run.documentCount + " Sanity documents",
    run.searchCount + " Search Console pages",
  ];
  const changes = run.changes || [];
  const count = (state) => [...changes, ...run.findings].filter((item) => item.state === state).length;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>SEO audit · ${esc(run.origin)}</title><style>${css}</style></head>
<body><main>
<header><b>SEO audit</b><span class="meta">${esc(scope)}${run.offline ? "" : " · " + esc(run.environment)} · ${esc(run.date.slice(0, 16).replace("T", " "))} UTC</span></header>
<h1>${esc(run.target)}</h1>
<p class="meta">${esc(inputs.join("  /  "))}</p>
<div class="overview">${stats.map(([value, name]) => `<div><b>${value}</b><span>${name}</span></div>`).join("")}</div>
${run.limits.length ? `<div class="note"><b>Coverage notes</b>${run.limits.map((note) => "<p>" + esc(note) + "</p>").join("")}</div>` : ""}
${run.model ? `<p style="margin-top:16px"><b>Sanity projection</b> · ${run.model.expectedInSitemap} of ${run.model.documents} reviewed documents meet the starter’s sitemap filter. Among these, ${run.model.excerpt} descriptions use excerpts, ${run.model.summary} use summaries and ${run.model.missingDescription} have no description source.</p>` : ""}
${
  run.changes
    ? `<h2>Since ${esc(run.since)}</h2>
<p>${count("new")} new · ${count("persistent")} still open · ${count("fixed")} fixed · ${count("unverified")} unverified</p>
${
  changes.length
    ? table(
        ["Prior finding", "URL", "Target", "Result"],
        changes.map((item) => [item.label, item.url, item.target, item.state]),
      )
    : ""
}`
    : ""
}
${
  groups.length
    ? `<h2>What to address first</h2>
<form><input name="term" placeholder="Find an issue, URL or owner" aria-label="Filter findings">
<select name="priority" aria-label="Priority"><option value="">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="review">Review</option></select>
<output aria-live="polite">${groups.length} ${groups.length === 1 ? "group" : "groups"}</output></form>
${groups.map(detail).join("")}`
    : `<h2>${!run.offline && !c.html ? "No HTML available to assess" : "No issues detected in the completed checks"}</h2>`
}
<h2>Evidence</h2>
<details><summary><strong>Pages and metadata</strong><span>${pages.length} rows</span></summary>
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
    (run.offline ? p.doc?.title : p.title) || "—",
    p.doc?.descriptionField || (p.description ? "HTML" : "—"),
    (run.offline ? p.doc?.canonical : p.canonical) || "—",
    p.depth ?? "—",
  ]),
)}</details>
${
  run.preview
    ? `<details><summary><strong>Preview sample</strong></summary>${table(
        ["Path", "Preview", "Canonical"],
        pages
          .filter((p) => p.preview)
          .map((p) => [
            p.preview.url,
            p.preview.error || [p.preview.status, p.preview.noindex ? "noindex" : ""].join(" "),
            p.preview.canonical,
          ]),
      )}</details>`
    : ""
}
${
  run.skipped.length
    ? `<details><summary><strong>Skipped URLs</strong></summary>${table(
        ["URL", "Reason"],
        run.skipped.map((p) => [p.url, p.reason]),
      )}</details>`
    : ""
}
<p class="meta">Technical signals describe this run. Actual Google indexing requires Search Console verification.</p>
</main><script>${interaction}</script></body></html>`;
}
