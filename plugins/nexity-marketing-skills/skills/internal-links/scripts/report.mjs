import { reportPage, reportTime } from "./nexity-report.mjs";
const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const embedJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, " ");

const STYLE = `
#results section{padding:40px 0}
#results section:first-child{border-top:0}
#results h2{font-size:clamp(23px,3vw,30px);margin-bottom:8px}
#results h2 a{text-decoration:none}
#results h2 a:hover{text-decoration:underline}
.sentence mark{background:var(--fg);color:var(--bg);padding:0 3px;border-radius:4px}
.rejected{font-size:13px;color:var(--muted);margin-top:16px}
.row label{margin-left:auto}
`;

const SCRIPT = `
const data = JSON.parse(document.getElementById("data").textContent);
const storeKey = "internal-links:" + data.meta.site + ":" + data.meta.generatedAt;
const saved = JSON.parse(localStorage.getItem(storeKey) || "{}");
const state = {};
for (const item of data.items) state[item.id] = saved[item.id] ?? false;
const save = () => { localStorage.setItem(storeKey, JSON.stringify(state)); count(); };
const el = (tag, attrs, ...children) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (name === "class") node.className = value; else if (name.startsWith("on")) node.addEventListener(name.slice(2), value); else node.setAttribute(name, value === true ? "" : value);
  }
  for (const child of children.flat()) if (child !== null && child !== undefined && child !== false) node.append(child);
  return node;
};
const sentence = (item) => {
  const text = item.sentence.text;
  const from = item.start - item.sentence.offset;
  const to = item.end - item.sentence.offset;
  return el("div", { class: "sentence" }, text.slice(0, from), el("mark", null, text.slice(from, to)), text.slice(to));
};
const card = (item) => {
  const node = el("article", { class: "card" + (state[item.id] ? " approved" : "") },
    sentence(item),
    el("div", { class: "row" },
      el("span", null, "→ ", el("a", { href: item.targetUrl, target: "_blank", rel: "noopener" }, item.targetTitle || item.targetPath), " ", item.targetPath),
      el("span", { class: "tag" }, item.kind === "candidate" ? "name match" : "agent"),
      item.reason ? el("span", null, item.reason) : null,
      el("label", null, el("input", { type: "checkbox", checked: state[item.id], onchange: (event) => { state[item.id] = event.target.checked; node.classList.toggle("approved", state[item.id]); save(); } }), " Approve")));
  return node;
};
const render = () => {
  const query = document.getElementById("search").value.toLowerCase();
  const main = document.getElementById("results");
  main.replaceChildren(...data.sources.map((source) => {
    const items = data.items.filter((item) => item.sourceId === source.id && (!query || JSON.stringify(item).toLowerCase().includes(query)));
    const rejected = data.rejected.filter((entry) => entry.sourceId === source.id);
    if (query && !items.length) return null;
    return el("section", null,
      el("h2", null, el("a", { href: source.url, target: "_blank", rel: "noopener" }, source.title || source.path)),
        el("span", { class: "meta" }, source.path, " · ", items.length + " proposed"),
      items.length ? items.map(card) : el("div", { class: "meta" }, source.note || "No link proposed."),
      rejected.length ? el("details", { class: "rejected" }, el("summary", null, rejected.length + " rejected by the checks"), rejected.map((entry) => el("div", null, '"' + (entry.anchor || "") + '" → ' + (entry.target || "") + ": " + entry.reason))) : null);
  }).filter(Boolean));
  if (!main.childElementCount) main.append(el("p", {class: "muted"}, "No articles match this search."));
  count();
};
const count = () => { document.getElementById("count").textContent = Object.values(state).filter(Boolean).length + " approved of " + data.items.length; };
const exportJson = () => JSON.stringify({ site: data.meta.site, generatedAt: data.meta.generatedAt, exportedAt: new Date().toISOString(),
  items: data.items.filter((item) => state[item.id]).map(({ id, sourcePath, sourceTitle, sourceUrl, block, start, end, anchor, sentence, target, targetPath, targetTitle, targetUrl }) => ({ id, sourcePath, sourceTitle, sourceUrl, block, start, end, anchor, sentence, target, targetPath, targetTitle, targetUrl })) }, null, 2);
document.getElementById("search").addEventListener("input", render);
document.getElementById("approve-all").addEventListener("click", () => { for (const item of data.items) state[item.id] = true; save(); render(); });
document.getElementById("download").addEventListener("click", () => {
  const link = el("a", { href: URL.createObjectURL(new Blob([exportJson()], { type: "application/json" })), download: "approved.json" });
  document.body.append(link); link.click(); link.remove();
});
document.getElementById("copy").addEventListener("click", async (event) => { await navigator.clipboard.writeText(exportJson()); event.target.textContent = "Copied"; });
render();
`;

export const buildReport = ({ meta, sources, items, rejected }) => {
  const destinations = new Set(items.map((item) => item.targetUrl)).size;
  return reportPage({
    skill: "internal-links",
    title: "Internal links review",
    meta: `Generated ${reportTime(meta.generatedAt)}`,
    ledeHtml: `Review the proposed links for <strong>${escapeHtml(meta.site)}</strong>. Each highlighted phrase shows where the link would go.`,
    figures: [
      [sources.length, sources.length === 1 ? "article" : "articles"],
      [items.length, items.length === 1 ? "proposed link" : "proposed links"],
      [destinations, destinations === 1 ? "destination" : "destinations"],
      [rejected.length, "rejected by checks"],
    ],
    css: STYLE,
    toolsHtml: `<div class="nav-group">Review</div>
      <input id="search" type="search" placeholder="Search" aria-label="Search proposals">
      <button id="approve-all">Approve all</button>
      <div class="nav-group">Export</div>
      <output id="count" aria-live="polite"></output>
      <button id="copy">Copy JSON</button>
      <button id="download" class="primary">Download approved.json</button>`,
    contentHtml: '<div id="results"></div>',
    endHtml: `<script id="data" type="application/json">${embedJson({ meta, sources, items, rejected })}</script>
      <script>${SCRIPT}</script>`,
  });
};
