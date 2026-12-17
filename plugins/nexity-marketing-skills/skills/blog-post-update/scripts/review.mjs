// The Gate 3 review page: one self-contained HTML file in the run folder. It shows the whole
// change (text, metadata, images, checks) and records nothing: approval is the `gate` command,
// bound to the files' hashes, so reading the page can never be mistaken for signing it.
import { diffChunks, markdownChunks } from "./lib.mjs";
import { reportPage } from "./nexity-report.mjs";

const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const STYLE = `
.brief p{font-size:14px;color:var(--muted);max-width:68ch;margin:0 0 12px}
h2{margin-bottom:24px}
.blockers,.del{color:var(--destructive)}
ul{padding-left:20px}
.meta th{width:24%;white-space:normal}
.meta tr.changed td:last-child,.chunk .ins{background:var(--secondary);color:var(--fg)}
.chunk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;background:var(--border);border:1px solid var(--border);border-radius:14px;overflow:hidden;margin:12px 0;break-inside:avoid}
.chunk>div{background:var(--bg);padding:12px 16px;white-space:pre-wrap;font-size:14px}
.chunk img{max-width:min(100%,320px);display:block;margin-top:8px;border-radius:8px}
.chunk .label{grid-column:1/-1;font:400 12px/1.5 var(--mono);color:var(--muted);padding:6px 16px}
.same{color:var(--muted);font-size:13px;margin:12px 0;padding-left:12px;border-left:1px solid var(--input)}
.images{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:16px}
.images figure{margin:0;border:1px solid var(--border);border-radius:14px;padding:12px}
.images img{width:100%;height:auto;display:block;border-radius:8px}
.images figcaption{font-size:13px;color:var(--muted);margin-top:8px}
@media (max-width:680px){
  .chunk{grid-template-columns:minmax(0,1fr)}
  .chunk>div:empty{display:none}
  .chunk .del:before,.chunk .ins:before{display:block;color:var(--muted);font-size:12px;margin-bottom:6px}
  .chunk .del:before{content:"Before"}
  .chunk .ins:before{content:"After"}
  .meta td,.meta th{padding:10px 6px}
}
`;

const preview = (chunk) => {
  const text = chunk.replace(/\s+/g, " ").trim();
  return text.length > 120 ? `${text.slice(0, 119)}…` : text;
};

// A new image from this run shows as itself, next to its Markdown.
const cell = (chunk) => {
  if (chunk === undefined) return "";
  const image = chunk.trim().match(/^!\[[^\]]*\]\((images\/[^)\s]+)\)$/);
  return `${escapeHtml(chunk)}${image ? `<img src="${escapeHtml(image[1])}" alt="">` : ""}`;
};

const diffSection = (before, candidate) => {
  const out = [];
  let unchanged = [];
  const flush = () => {
    if (unchanged.length) out.push(`<p class="same">${unchanged.length} unchanged: ${escapeHtml(preview(unchanged[0]))}${unchanged.length > 1 ? " …" : ""}</p>`);
    unchanged = [];
  };
  for (const operation of diffChunks(markdownChunks(before), markdownChunks(candidate))) {
    if (operation.type === "same") {
      unchanged.push(operation.before);
      continue;
    }
    flush();
    out.push(
      `<div class="chunk"><div class="label">${operation.type}</div><div class="${operation.before === undefined ? "" : "del"}">${cell(operation.before)}</div><div class="${operation.after === undefined ? "" : "ins"}">${cell(operation.after)}</div></div>`,
    );
  }
  flush();
  return out.join("\n");
};

export const buildReviewPage = ({ title, url, route, before, candidate, candidateHash, metadata, blockers, findings, unchecked = [], images = [], counts, validated }) => reportPage({
  skill: "blog-post-update",
  title: `Gate 3: ${title}`,
  meta: `Editorial review · ${route}`,
  ledeHtml: `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a> · ${escapeHtml(counts.same)} unchanged blocks`,
  figures: [[counts.changed,"changed","text"], [counts.added,"added","text"], [counts.removed,"removed","text"], [counts.formatting,"formatting or links","text"]],
  nav: [
    ["Review", [["overview","At a glance"], ["blockers","Open blockers",blockers.length]]],
    ["Changes", [["metadata","Metadata"], images.length && ["images","New images",images.length], ["text","Text comparison"]].filter(Boolean)],
    ["Checks", [["findings","Findings",findings.length], unchecked.length && ["unchecked","Unchecked links",unchecked.length]].filter(Boolean)],
  ],
  css: STYLE,
  briefHtml: `<div class="brief"><p><strong>Reading this page is not approving it.</strong> The approval is recorded by
<code>gate --name=gate3 --by="&lt;your name&gt;"</code> against the files' hashes (candidate.md <code>${escapeHtml(candidateHash.slice(0, 12))}</code>).
A change to the candidate or the metadata afterwards makes it stale.${validated ? "" : " <strong>Validation is missing or older than the candidate: run validate before approving.</strong>"}</p></div>`,
  contentHtml: `<section id="blockers"><h2>Open blockers</h2>
${blockers.length ? `<ul class="blockers">${blockers.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : '<p class="ok">No open blockers.</p>'}
</section>
<section id="metadata"><h2>Metadata</h2><div class="tablewrap">
<table class="meta"><tr><th></th><th>Before</th><th>After</th></tr>
${metadata.map((field) => `<tr class="${field.before !== field.after ? "changed" : ""}"><th>${escapeHtml(field.label)}</th><td>${escapeHtml(field.before) || "<em>empty</em>"}</td><td>${escapeHtml(field.after) || "<em>empty</em>"}</td></tr>`).join("\n")}
</table></div></section>
${images.length ? `<section id="images"><h2>New images (drafts until a person uploads them)</h2>\n<div class="images">${images.map((image) => `<figure><img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt ?? "")}"><figcaption><code>${escapeHtml(image.file)}</code>${image.alt ? `<br>alt: ${escapeHtml(image.alt)}` : "<br><strong>no alt text</strong>"}${image.caption ? `<br>caption: ${escapeHtml(image.caption)}` : ""}<br>from ${escapeHtml(image.from)}</figcaption></figure>`).join("\n")}</div></section>` : ""}
<section id="text"><h2>Text, before and after</h2>
${diffSection(before, candidate)}
</section>
<section id="findings"><h2>Findings (the editor decides)</h2>
${findings.length ? `<ul>${findings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "<p>No findings.</p>"}
</section>
${unchecked.length ? `<section id="unchecked"><h2>Links not checked (verify by hand)</h2><ul>${unchecked.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}`,
});
