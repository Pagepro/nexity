import { esc, plural, table } from "./report-html.mjs";

const targets = { title: "Page title", description: "Meta description", heading: "Heading", body: "Article text" };
const source = { user: "Provided by you", "search-console": "Search Console", inferred: "Inferred from the page" };
const fit = { aligned: "Aligned", partial: "Partial match", mismatch: "Mismatch" };

export const pageCss = `
.review h3,.edit h3{margin:28px 0 10px;font:400 23px/1.3 var(--heading);letter-spacing:-.02em}
.review p,.edit p{max-width:68ch;color:var(--muted)}
.review dl{margin-top:24px}
.review .query{font:400 24px/1.35 var(--heading);margin:28px 0 10px}
.review .tag{margin-right:8px;vertical-align:middle}
.review blockquote{margin:20px 0 8px;padding:2px 0 2px 16px;border-left:1px solid var(--ring);max-width:66ch}
.review blockquote+p{margin:0 0 24px;font-size:14px}
.review h3+details{border-top:0}
.edit{margin-top:32px;padding:24px 0 0;border-top:1px solid var(--border);scroll-margin-top:72px}
.edit h3,.edit p{margin:0}
.edit .meta{margin:6px 0 16px}
.edit dl{margin-top:18px}
.edits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-radius:14px;border:1px solid var(--border);overflow:hidden}
.edits>div{padding:16px 20px}
.edits>div+div{background:var(--card);border-left:1px solid var(--border)}
.edits span{display:flex;justify-content:space-between;align-items:center;height:30px;font-size:13px;color:var(--muted);margin-bottom:10px}
.edits p{white-space:pre-wrap}
.edits .replacement{color:var(--fg)}
.edits button{padding:4px 12px;font-size:12px}
#signals td:first-child{width:26%;color:var(--muted)}
#signals td:last-child{width:22%;color:var(--muted)}
#outline .tablewrap{margin:0}
#outline td:first-child{min-width:52px}
#destinations td:nth-child(2){width:38%}
@media (max-width:680px){
  .edits{grid-template-columns:minmax(0,1fr)}
  .edits>div+div{border:0;border-top:1px solid var(--border)}
}
@media print{.edits button{display:none}.edit{break-inside:avoid}}
`;

export const copyEdits = `
document.querySelectorAll("[data-copy]").forEach(button => button.addEventListener("click", async () => {
  const value = document.getElementById(button.dataset.copy);
  try {
    await navigator.clipboard.writeText(value.textContent);
    button.textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(value);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    button.textContent = "Selected";
    if (document.execCommand?.("copy")) button.textContent = "Copied";
  }
  setTimeout(() => {button.textContent = "Copy";}, 2500);
}));
`;

export function editPriorities(review) {
  return (review?.fixes || []).map((fix, i) => ({
    id: "edit-" + (i + 1),
    label: fix.action,
    hint: targets[fix.target],
  }));
}

function supporting(items) {
  return items.map(({ quote, reason }) => `<blockquote>${esc(quote)}</blockquote><p>${esc(reason)}</p>`).join("");
}

function edits(fixes) {
  if (!fixes.length) return "";
  return `<section id="edits"><h2>Suggested edits</h2>
  <p class="meta">AI drafts in priority order. Review before publishing.</p>
  ${fixes
    .map(
      (fix, i) => `<article class="edit" id="edit-${i + 1}">
    <h3>${i + 1}. ${esc(fix.action)}</h3>
    <p class="meta">${esc(fix.owner)} · ${esc(fix.location)}</p>
    <div class="edits">
      <div><span>Current</span><p>${esc(fix.before) || "Missing"}</p></div>
      <div><span>Suggested <button type="button" data-copy="text-${i}" aria-live="polite">Copy</button></span><p id="text-${i}" class="replacement">${esc(fix.after)}</p></div>
    </div>
    <dl><dt>Why</dt><dd>${esc(fix.reason)}</dd><dt>Verify</dt><dd>${esc(fix.verify)}</dd></dl>
  </article>`,
    )
    .join("")}</section>`;
}

export function editorial(review) {
  if (!review) return "";
  const { intent, quality, fixes } = review;
  return `<section id="intent" class="review">
    <h2>Search intent</h2>
    <div class="query">${esc(intent.query)}</div>
    <div class="meta"><span class="tag">${fit[intent.fit]}</span> ${source[intent.source]} · AI assessment</div>
    <div class="prose"><p>${esc(intent.task)}</p></div>
    ${supporting([intent])}
  </section>
  <section id="quality" class="review">
    <h2>Content quality</h2>
    <p>${esc(quality.assessment)}</p>
    ${quality.strengths.length ? `<h3>What works</h3>${supporting(quality.strengths)}` : ""}
    ${quality.gaps.length ? `<h3>Where readers may get stuck</h3>${supporting(quality.gaps)}` : ""}
  </section>
  ${edits(fixes)}`;
}

function metadata(run, page) {
  const s = run.signals;
  const { openGraph: og, twitter } = s;
  const listed = page.listed ? "Listed" : run.maps?.complete ? "Not listed" : "Unconfirmed";
  const declared = (key) => page.tags.some((t) => t.name === key && t.value);
  const card = (field) =>
    !twitter[field]
      ? "Missing"
      : declared("twitter:" + field) || (field === "image" && declared("twitter:image:src"))
        ? "Explicit"
        : "From Open Graph";
  return `<section id="signals" class="review"><h2>Page signals</h2>
    <p>${page.rendered ? "Supplied rendered HTML and HTTP response" : "Server HTML and HTTP headers"} · ${esc(page.status)} · ${esc(page.url)}</p>
    ${table(
      ["Signal", "Observed value", "Detail"],
      [
        ["Title", page.title, plural(s.titleLength, "character")],
        ["Description", page.description, plural(s.descriptionLength, "character")],
        [
          "Canonical",
          page.canonical,
          !page.canonical ? "Missing" : page.canonical === page.url ? "Self" : "Another URL",
        ],
        [
          "Googlebot",
          page.google?.allow ? "Allowed by robots.txt" : "Disallowed by robots.txt",
          page.google?.pattern,
        ],
        [
          "Robots directives",
          [page.robots, ...page.tags.filter((t) => ["robots", "googlebot"].includes(t.name)).map((t) => t.value)]
            .filter(Boolean)
            .join(" · ") || "None observed",
          page.noindex ? "noindex" : "No noindex observed",
        ],
        ["Sitemap", listed, run.maps?.complete ? "Complete scan" : "Partial scan"],
        ["Language", page.lang, "html[lang]"],
        ["Viewport", page.tags.find((t) => t.name === "viewport")?.value, "Meta tag"],
        [
          "JSON-LD",
          s.schemaTypes.join(", ") || "No types found",
          page.schema.invalid === 1 ? "1 invalid entry" : page.schema.invalid + " invalid entries",
        ],
        ["Images", plural(s.images.total, "image"), `${s.images.missing} missing alt · ${s.images.empty} empty`],
      ],
    )}
    <h3>Social previews</h3>
    ${table(
      ["Field", "Value", "Source"],
      [
        ["Open Graph title", og.title, "og:title"],
        ["Description", og.description, "og:description"],
        ["Image", og.image, page.image?.status ? "HTTP " + page.image.status : "Not fetched"],
        ["URL", og.url, "og:url"],
        ["Type", og.type, "og:type"],
        ["X card", twitter.card, "twitter:card"],
        ["X title", twitter.title, card("title")],
        ["X description", twitter.description, card("description")],
        ["X image", twitter.image, card("image")],
      ],
    )}
  </section>`;
}

function headings(page, s) {
  return `<section id="outline" class="review"><h2>Heading structure</h2>
    <p>${s.headingCounts.map((n, i) => "H" + (i + 1) + " × " + esc(n)).join(" · ")}</p>
    <details><summary><span class="name">Heading outline</span><span class="meta">${plural(page.headings.length, "heading")}</span></summary>
    ${table(
      ["Level", "Text", "Region"],
      page.headings.map((h) => [
        "H" + h.level,
        h.text || "Empty",
        [h.region, h.srOnly && "screen reader only"].filter(Boolean).join(" · "),
      ]),
    )}
    </details></section>`;
}

function destinations(page, s) {
  const checks = page.linkChecks || [];
  const { internal, external, nofollow, unnamed, generic } = s.links;
  return `<section id="destinations" class="review"><h2>Links</h2>
    <p>${internal} internal · ${external} external · ${nofollow} nofollow · ${unnamed} without a clear label · ${generic} generic</p>
    <p>Tested ${checks.length} of ${page.linkCandidates ?? 0} eligible internal destinations. Only the requested page was audited. External links were counted only.</p>
    ${
      checks.length
        ? table(
            ["Link text", "URL", "Response", "Result"],
            checks.map((l) => [
              l.text || "Unlabelled",
              l.url,
              [...l.trail.map((h) => h.status), l.status].filter(Boolean).join(" → "),
              l.error
                ? "Unverified · " + l.error
                : [404, 410].includes(l.status)
                  ? "Broken"
                  : l.final !== l.url
                    ? l.final
                    : "Reachable",
            ]),
          )
        : ""
    }
    </section>`;
}

export function pageDetails(run, page) {
  if (!run.signals) return "";
  return metadata(run, page) + headings(page, run.signals) + destinations(page, run.signals);
}
