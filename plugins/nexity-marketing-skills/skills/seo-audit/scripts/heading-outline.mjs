import { esc, pageSource, plural } from "./report-html.mjs";
import { headingGaps, headingSignals } from "./onpage.mjs";
import { address } from "./http.mjs";
import { promptButton } from "./agent-prompt.mjs";

export const outlineCss = `
.outline-picker{display:grid;grid-template-columns: minmax(0,2fr) minmax(0,3fr) auto;gap:12px;align-items:center;margin:22px 0}
.outline-picker input[type=search],.outline-picker select{min-width:0;width:100%;text-overflow:ellipsis}
#outline-page h3{margin:24px 0 0;font:400 23px/1.3 var(--heading);letter-spacing:-.02em}
#outline-page .page-source{margin:10px 0 20px}
#outline-page p{color:var(--muted)}
@media(max-width:680px){.outline-picker{grid-template-columns:minmax(0,1fr);gap:8px}}
@media print{.outline-picker{display:none}}
#outline .tree-toggle{font-size:15px;padding:16px 0}
.tree-toggle .meta{flex:1}
.tree-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:4px 0 16px}
.level-counts{display:flex;flex-wrap:wrap;gap:8px 18px;font:400 12px var(--mono);color:var(--muted)}
.level-counts b{font-weight:500;color:var(--fg)}
.tree,.tree ol{list-style:none;padding:0;margin:0}
.tree{--step:28px;--branch:14px}
.tree details>ol{margin-inline-start:var(--branch);padding-inline-start:var(--step)}
.tree details>ol>li{position:relative}
.tree details>ol>li::before,.tree details>ol>li::after{content:"";position:absolute;inset-inline-start:calc(-1 * var(--step));pointer-events:none}
.tree details>ol>li::before{width:calc(var(--step) - 5px);top:22px;border-top:1px solid var(--input)}
.tree details>ol>li::after{top:0;bottom:0;border-inline-start:1px solid var(--input)}
.tree details>ol>li:last-child::after{height:22px}
.tree details{border:0}
.tree .node{padding:10px 0;display:flex;align-items:flex-start;gap:10px;line-height:24px;min-height:44px;font-size:14px}
.tree .level{font:400 12px/24px var(--mono);color:var(--muted);background:var(--card);border-radius:6px;min-width:32px;text-align:center}
.tree .node-text{flex:1;min-width:0}
.tree summary .node-text{font-weight:500}
.tree summary:hover .node-text{text-decoration:underline;text-underline-offset:4px}
.tree .node small{font-size:12px;color:var(--muted);margin-inline-start:8px}
.tree .node.flag .level{color:var(--destructive);background:var(--destructive-soft)}
.tree .node .flag-text{color:var(--destructive)}
.tree .node .meta{line-height:24px}
@media(max-width:680px){
  .tree{--step:10px;--branch:6px}
  .tree .node{gap:7px}
  .tree .level{min-width:26px}
  .tree-toggle{flex-wrap:wrap}
}
@media print{.tree-toolbar button{display:none}.tree .node{padding:5px 0;min-height:0;break-inside:avoid}.tree details>ol>li::before{top:16px}.tree details>ol>li:last-child::after{height:16px}}
`;

function branches(headings) {
  const root = { level: 0, children: [] };
  const path = [root];
  const gaps = headingGaps(headings);
  for (const [i, h] of headings.entries()) {
    while (path.length > 1 && path.at(-1).level >= h.level) path.pop();
    const jump = gaps.get(i);
    const node = { ...h, jump, children: [], count: 0 };
    for (const parent of path) {
      parent.count++;
      if (jump || !h.text) parent.show = true;
    }
    path.at(-1).children.push(node);
    path.push(node);
  }
  return root.children;
}

function tree(nodes, pl) {
  return `<ol class="tree-list">${nodes
    .map((h) => {
      const region = [
        h.region !== "body" && h.region,
        h.srOnly && (pl ? "tylko dla czytników" : "screen reader only"),
      ]
        .filter(Boolean)
        .join(" · ");
      const warning = h.jump
        ? (pl ? "Pominięty poziom" : "Skipped level") + " · " + h.jump
        : !h.text
          ? pl
            ? "Brak tekstu"
            : "Empty heading"
          : "";
      const cls = warning ? "node flag" : "node";
      const content = `<span class="level">H${esc(h.level)}</span><span class="node-text"><bdi>${esc(h.text)}</bdi>${region ? `<small>${esc(region)}</small>` : ""}${warning ? `<small class="flag-text">${esc(warning)}</small>` : ""}</span>`;
      if (!h.count) return `<li><div class="${cls}">${content}</div></li>`;
      const label = pl ? "Podnagłówki · " + h.count : plural(h.count, "subheading");
      return `<li><details${h.show || h.level === 1 ? " open" : ""}><summary class="${cls}">${content}<span class="meta" aria-label="${esc(label)}" title="${esc(label)}">${h.count}</span></summary>${tree(h.children, pl)}</details></li>`;
    })
    .join("")}</ol>`;
}

function outlinePrompt(page, s, pl, id) {
  const primary = page.headings.filter((h) => h.level === 1 && h.text);
  const empty = page.headings.filter((h) => !h.text).length;
  if (primary.length === 1 && !empty && !s.jumps.length) return "";
  const evidence = [
    `H1 · ${primary.length}${primary.length ? " · " + primary.map((h) => h.text).join(" / ") : ""}`,
    empty && (pl ? "Puste nagłówki · " : "Empty headings · ") + empty,
    s.jumps.length && (pl ? "Pominięte poziomy · " : "Skipped levels · ") + s.jumps.length,
    ...s.jumps.slice(0, 6),
  ]
    .filter(Boolean)
    .join("\n");
  return promptButton(id, {
    pl,
    title: pl ? "Sprawdź strukturę nagłówków" : "Check the page heading hierarchy",
    sources: [{ url: page.url, evidence }],
    problem: page.outlineNote,
    action: pl
      ? "Sprawdź układ sekcji. Popraw potwierdzone błędy hierarchii w źródle. Zachowaj wygląd w CSS, treść, linki i identyfikatory sekcji."
      : "Check the actual section nesting. Fix confirmed hierarchy issues at the source. Keep visual styling in CSS and preserve existing copy, links and section IDs.",
    verify: pl
      ? "Sprawdź w HTML z serwera, czy jest jeden opisowy H1, a nagłówki sekcji mają tekst i logiczne poziomy."
      : "Inspect the server HTML for one descriptive H1, non-empty headings and logical levels for each section.",
  });
}

function outlineBody(page, s, pl, promptId = "outline") {
  const site = promptId !== "outline";
  const total = page.headings.length;
  const count = pl ? "Liczba nagłówków · " + total : plural(total, "heading");
  const gaps = s.jumps.length;
  const gapLabel = gaps
    ? pl
      ? "Pominięte poziomy · " + gaps
      : plural(gaps, "skipped level")
    : pl
      ? "Bez pominiętych poziomów"
      : "No skipped levels";
  const breakdown = s.headingCounts.map((n, i) => `<span>H${i + 1} <b>${esc(n)}</b></span>`).join("");
  return `<p>${count}${total ? ` · ${esc(s.headingCounts[0])} H1 · <span class="${gaps ? "issue" : ""}">${gapLabel}</span>` : ""}</p>
    ${outlinePrompt(page, s, pl, promptId)}
    ${
      total
        ? `<details ${site ? 'class="outline-tree"' : 'id="heading-tree"'}>
      <summary class="tree-toggle">${pl ? "Hierarchia nagłówków" : "Heading outline"}<span class="meta">${pl ? "Kolejność na stronie" : "In document order"}</span></summary>
      <div class="tree-toolbar">
        <div class="level-counts">${breakdown}</div>
        <button type="button" hidden data-toggle-all="#heading-branches details" aria-controls="heading-branches"></button>
      </div>
      <div class="tree"${site ? "" : ' id="heading-branches"'}>${tree(branches(page.headings), pl)}</div>
    </details>`
        : ""
    }`;
}

export function headings(page, s, pl) {
  const title = pl ? "Struktura nagłówków" : "Heading structure";
  return `<section id="outline" class="review"><h2>${title}</h2>
    ${pageSource(page.url, pl)}${outlineBody(page, s, pl)}</section>`;
}

export function siteHeadings(pages, preferred) {
  const available = pages.filter(
    (p) => p.observed && (!p.final || p.url === p.final) && Array.isArray(p.headings) && address(p.url),
  );
  if (!available.length) return null;
  available.sort((a, b) => a.url.localeCompare(b.url, "en"));
  const initial = available.find((p) => p.url === preferred) || available[0];
  const options = available.map(
    (p) =>
      `<option value="${esc(p.url)}"${p === initial ? " selected" : ""}>${esc(p.url.slice(new URL(p.url).origin.length))} · ${esc(p.title || "Untitled")}</option>`,
  );
  function panel(p, index) {
    return `<h3>${esc(p.title || p.headings.find((h) => h.level === 1)?.text || p.url)}</h3>
      ${pageSource(p.url)}${p.outlineNote ? `<p>${esc(p.outlineNote)}</p>` : ""}
      ${outlineBody(p, headingSignals(p.headings), false, "outline-" + index)}`;
  }
  const templates = available
    .filter((p) => p !== initial)
    .map((p, i) => `<template data-page="${esc(p.url)}">${panel(p, i + 1)}</template>`);
  return {
    count: available.length,
    html: `<section class="review" id="outline">
      <h2>Page headings</h2>
      <p class="meta">Choose a page to inspect its headings in document order. Only pages with observed HTML are available.</p>
      <div class="outline-picker">
        <input type="search" aria-label="Filter pages by URL or title" placeholder="Find a URL or page title">
        <select aria-label="Choose a page" aria-controls="outline-page">${options.join("")}</select>
        <output aria-live="polite">${plural(available.length, "page")}</output>
      </div>
      <div id="outline-page">${panel(initial, 0)}</div>
      ${templates.join("")}
    </section>`,
  };
}
