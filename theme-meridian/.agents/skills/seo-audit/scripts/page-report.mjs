import { esc, pageSource, plural, table } from "./report-html.mjs";
import { address } from "./http.mjs";
import { headings, outlineCss } from "./heading-outline.mjs";
import { editPrompt, promptButton, replacementText } from "./agent-prompt.mjs";

export const pageCss =
  outlineCss +
  `
.review h3{margin:28px 0 10px;font:400 23px/1.3 var(--heading);letter-spacing:-.02em}
.review p,.edit p{max-width:68ch;color:var(--muted)}
.review dl{margin-top:24px}
.review .query{font:400 24px/1.35 var(--heading);margin:28px 0 10px}
.review .tag{margin-right:8px;vertical-align:middle}
.review blockquote{margin:20px 0 8px;padding:2px 0 2px 16px;border-left:1px solid var(--ring);max-width:66ch}
.review h3+details{border-top:0}
.edit{scroll-margin-top:72px}
.edit>summary{justify-content:space-between}
.edit>summary:hover .name,.finding>summary:hover .name{text-decoration:underline;text-decoration-color:var(--ring);text-underline-offset:5px}
.edit .name{display:block;font-size:24px;margin-top:8px}
.edit .row{gap:6px 12px}
.edit p,.edit .row,.edit .body>dl:first-child{margin:0}
.edit .body{padding:0 0 30px}
.edit .body .issue,.edit .draft .copy-label{font-weight:500}
.edit .body .issue{color:var(--destructive)}
.edit .draft .copy-label,.edit .draft button{color:var(--positive)}
.edit .draft button{border-color:var(--positive-border);background:var(--positive-soft)}
.edit .draft button:hover{border-color:var(--positive)}
.edit .body .copy-label b{font:500 16px/1 var(--mono);margin-right:6px}
.edit summary .tag{text-transform:none}
.edit dl{grid-template-columns:138px minmax(0,1fr)}
.edit details{margin-top:14px;border:0}
.edit details summary{font-size:14px;color:var(--muted);padding:8px 0;min-height:40px;width:fit-content}
.edit blockquote{margin:12px 0;padding-left:14px;border-left:1px solid var(--ring);color:var(--muted)}
.edit .tablewrap{margin:16px 0 0;background:var(--bg)}
.edit td{min-width:0}
.edit td:first-child{width:24%}
.edit textarea{margin-top:16px}
.edit .draft p{color:var(--fg)}
.edit details.check summary{color:var(--fg)}
.edit dl{margin-top:18px}
.edits{margin-top:22px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-radius:14px;border:1px solid var(--border);overflow:hidden}
.edits>div{padding:16px 20px}
.edits>div+div{background:var(--positive-soft);border-left:1px solid var(--border)}
.edits .removed{background:var(--issue-soft)}
.edits .copy-label{display:flex;justify-content:space-between;align-items:center;height:30px;font-size:13px;color:var(--muted);margin-bottom:10px}
.edits p{white-space:pre-wrap}
.edits.stacked{grid-template-columns:minmax(0,1fr)}
.edits.stacked>div+div{border:0;border-top:1px solid var(--border)}
.edits button{padding:6px 12px;font-size:12px}
.edits .draft .tablewrap{background:var(--card)}
.edits .draft td:last-child{font-weight:500}
.review .passage{border:0}
.review .passage summary{font-size:14px;padding:8px 0;min-height:40px;width:fit-content;color:var(--muted)}
.review .passage blockquote{margin-top:0}
.review .support{max-width:68ch;margin:12px 0 0}
.review .strength{color:var(--positive)}
.review .gap{color:var(--destructive)}
.review .outcome{margin-top:20px}
.review .outcome,.review .outcome p{color:var(--fg)}
#signals td:first-child{width:26%;color:var(--muted)}
#signals td:last-child{width:22%;color:var(--muted)}
#destinations td:nth-child(2){width:38%}
#destinations .broken td:last-child{color:var(--destructive)}
#destinations .reachable td:last-child{color:var(--positive)}
.social{margin-top:24px}
.social>summary{justify-content:space-between}
.social .tablewrap{margin:0}
@media (max-width:680px){
  .edits{grid-template-columns:minmax(0,1fr)}
  .edits>div+div{border:0;border-top:1px solid var(--border)}
  .edit .name{font-size:21px}
  .edit .row{font-size:12px}
  .edits>div{padding:14px}
  .edits .copy-label{height:auto;min-height:26px;gap:8px;flex-wrap:wrap}
  .edits button{min-height:36px}
}
@media screen and (max-width:920px){.edit .draft .tablewrap{background:transparent}.edit tr{background:var(--bg)}.edit tr:last-child{margin-bottom:0}}
@media print{.edits button,.edit textarea{display:none}.edits{overflow:visible}.edit summary{break-after:avoid}}
`;

const priority = {
  first: ["Start here", "Najpierw"],
  next: ["Next", "W drugiej kolejności"],
  optional: ["Optional", "Opcjonalnie"],
};

function label(pair, pl) {
  return pair[pl ? 1 : 0];
}

export function editPriorities(review) {
  const pl = review?.language === "pl";
  return (review?.fixes || []).flatMap((fix, i) =>
    fix.priority === "optional"
      ? []
      : [
          {
            id: "edit-" + (i + 1),
            label: fix.action,
            hint: fix.impact,
            priority: label(priority[fix.priority], pl),
          },
        ],
  );
}

function supporting(items, pl) {
  return items
    .map(
      ({ quote, reason }) =>
        `<p class="support">${esc(reason)}</p><details class="passage"><summary>${pl ? "Zobacz cytat" : "View source text"}</summary><blockquote dir="auto">${esc(quote)}</blockquote></details>`,
    )
    .join("");
}

function replacement(fix, i, pl) {
  const data = fix.comparison;
  return `<div class="draft">
    <div class="copy-label"><span><b aria-hidden="true">+</b>${pl ? "Propozycja" : "Suggested copy"}</span>
      <button type="button" data-copy="text-${i}" aria-live="polite">${data ? (pl ? "Kopiuj z tabelą" : "Copy with table") : pl ? "Kopiuj" : "Copy"}</button>
    </div>
    <p dir="auto">${esc(fix.after)}</p>
    ${data ? table(data.columns, data.rows, { limit: 0 }) : ""}
    <textarea readonly hidden id="text-${i}" aria-label="${pl ? "Tekst do skopiowania" : "Copy text"}">${esc(replacementText(fix))}</textarea>
  </div>`;
}

function edit(fix, i, pl, expand, url) {
  const targets = pl
    ? { title: "Tytuł SEO", description: "Opis meta", heading: "Nagłówek", body: "Treść strony" }
    : { title: "Page title", description: "Meta description", heading: "Heading", body: "Page content" };
  const certainty =
    fix.confidence === "observed"
      ? pl
        ? "Widoczne na stronie"
        : "Observed on the page"
      : pl
        ? "Hipoteza redakcyjna"
        : "Editorial hypothesis";
  const extra = fix.evidence?.filter((quote) => quote !== fix.before) || [];
  const long = fix.comparison || fix.before.length + fix.after.length > 420;
  const observed = fix.confidence === "observed" && fix.priority !== "optional";
  return `<details class="edit" id="edit-${i + 1}"${expand && i === 0 && fix.priority !== "optional" ? " open" : ""}>
    <summary><span><span class="row"><span class="tag">${label(priority[fix.priority], pl)}</span>${targets[fix.target]} · ${certainty}</span>
    <span class="name">${esc(fix.action)}</span>${address(fix.url) ? `<span class="meta">${esc(new URL(fix.url).pathname)}</span>` : ""}</span></summary>
    <div class="body">
    ${pageSource(url, pl, { headings: fix.target === "heading" })}
    <dl><dt class="${observed ? "issue" : ""}">${observed ? "Problem" : pl ? "Kontekst" : "Context"}</dt><dd>${esc(fix.problem)}</dd>
    <dt>${pl ? "Wpływ na czytelnika" : "Reader impact"}</dt><dd>${esc(fix.impact)}</dd></dl>
    ${extra.length ? `<details><summary>${pl ? "Na czym opieram tę ocenę" : "Supporting passages"}</summary>${extra.map((quote) => `<blockquote>${esc(quote)}</blockquote>`).join("")}</details>` : ""}
    <div class="edits${long ? " stacked" : ""}">
      <div class="${observed ? "removed" : ""}"><div class="copy-label ${observed ? "issue" : ""}"><span>${observed ? '<b aria-hidden="true">−</b>' : ""}${pl ? "Obecnie na stronie" : "Current copy"}</span></div><p dir="auto">${esc(fix.before) || (pl ? "Brak" : "Missing")}</p></div>
      ${replacement(fix, i, pl)}
    </div>
    ${editPrompt("edit-" + (i + 1), fix, url, pl)}
    <details class="check"><summary>${pl ? "Gdzie wprowadzić i jak sprawdzić" : "Where to edit and how to verify"}</summary>
    <dl><dt>${pl ? "Kto i gdzie" : "Owner and location"}</dt><dd>${pl ? "Redakcja" : esc(fix.owner)} · ${pl && fix.location.startsWith("Page ") ? targets[fix.target] : esc(fix.location)}</dd>
    <dt>${pl ? "Jak sprawdzić" : "Verify"}</dt><dd>${esc(fix.verify)}</dd></dl>
    </details></div>
  </details>`;
}

export function suggestedEdits(review, expand = true, url = review?.url) {
  if (!review?.fixes.length) return "";
  const pl = review.language === "pl";
  return `<section id="edits"><div class="section-title"><h2>${pl ? "Proponowane zmiany" : "Suggested edits"}</h2>
    ${review.fixes.length > 1 ? '<button hidden type="button" data-toggle-all=".edit"></button>' : ""}</div>
  <p class="meta">${pl ? "Propozycje AI do akceptacji. Nic nie zostało opublikowane." : "AI drafts for review. Nothing has been published."}</p>
  ${review.fixes.map((fix, i) => edit(fix, i, pl, expand, fix.url || url)).join("")}</section>`;
}

export function editorial(review, url = review?.url) {
  if (!review) return "";
  const { intent, quality, needsEvidence } = review;
  const pl = review.language === "pl";
  const reviewTask = (section, problem, evidence) =>
    promptButton(section, {
      pl,
      review: true,
      title: intent.query,
      problem,
      sources: [{ url, evidence }],
      action: pl
        ? "Porównaj obietnicę strony z potrzebą czytelnika. Zaproponuj konkretną zmianę w języku strony i zaznacz brakujące fakty."
        : "Check the page promise against the reader’s task. Propose a specific edit in the original language and identify any facts that need confirmation.",
      verify: pl
        ? "Wskaż fragment, który po zmianie odpowie na pytanie czytelnika."
        : "Identify the exact passage that would answer the reader’s question after the edit.",
    });
  const source = pl
    ? { user: "Twoja fraza", "search-console": "Search Console", inferred: "Fraza wywnioskowana z treści" }
    : { user: "Provided by you", "search-console": "Search Console", inferred: "Inferred from the page" };
  const fit = pl
    ? { aligned: "Zgodna", partial: "Częściowo zgodna", mismatch: "Rozbieżna" }
    : { aligned: "Aligned", partial: "Partial match", mismatch: "Mismatch" };
  return `<section id="intent" class="review">
    <h2>${pl ? "Intencja wyszukiwania" : "Search intent"}</h2>
    ${pageSource(url, pl)}
    <div class="query">${esc(intent.query)}</div>
    <div class="meta"><span class="tag">${fit[intent.fit]}</span> ${source[intent.source]} · ${pl ? "Ocena AI" : "AI assessment"}</div>
    <div class="outcome"><p>${esc(intent.task)}</p></div>
    ${supporting([intent], pl)}
    ${intent.fit !== "aligned" ? reviewTask("intent", intent.reason, [intent.task, intent.quote].join("\n")) : ""}
  </section>
  <section id="quality" class="review">
    <h2>${pl ? "Jakość treści" : "Content quality"}</h2>
    ${pageSource(url, pl)}
    <p>${esc(quality.assessment)}</p>
    ${quality.strengths.length ? `<h3 class="strength">${pl ? "Co zachować" : "What works"}</h3>${supporting(quality.strengths, pl)}` : ""}
    ${quality.gaps.length ? `<h3 class="gap">${pl ? "Gdzie brakuje odpowiedzi" : "Where readers may get stuck"}</h3>${supporting(quality.gaps, pl)}` : ""}
    ${needsEvidence ? `<h3 id="needs-evidence">${pl ? "Co trzeba najpierw ustalić" : "Evidence still needed"}</h3><p>${esc(needsEvidence)}</p>` : ""}
    ${needsEvidence || (quality.gaps.length && !review.fixes.length) ? reviewTask("quality", needsEvidence || quality.assessment, quality.gaps.map((g) => g.quote + " — " + g.reason).join("\n")) : ""}
  </section>`;
}

function metadata(run, page, pl) {
  const s = run.signals;
  const characters = (n) => (pl ? "Znaki · " + n : plural(n, "character"));
  const missing = pl ? "Brak" : "Missing";
  const { openGraph: og, twitter } = s;
  const listed = page.listed
    ? pl
      ? "Adres obecny"
      : "Listed"
    : run.maps?.complete
      ? pl
        ? "Brak adresu"
        : "Not listed"
      : pl
        ? "Nie ustalono"
        : "Unconfirmed";
  const declared = (key) => page.tags.some((t) => t.name === key && t.value);
  const card = (field) =>
    !twitter[field]
      ? missing
      : declared("twitter:" + field) || (field === "image" && declared("twitter:image:src"))
        ? pl
          ? "Osobny znacznik"
          : "Explicit"
        : pl
          ? "Z Open Graph"
          : "From Open Graph";
  return `<section id="signals" class="review"><h2>${pl ? "Metadane" : "Page signals"}</h2>
    <p>${page.rendered ? (pl ? "Dostarczony HTML po renderowaniu i odpowiedź HTTP" : "Supplied rendered HTML and HTTP response") : pl ? "HTML z serwera i nagłówki HTTP" : "Server HTML and HTTP headers"} · ${esc(page.status)} · ${esc(page.url)}</p>
    ${table(
      pl ? ["Element", "Odczytana wartość", "Szczegóły"] : ["Signal", "Observed value", "Detail"],
      [
        [pl ? "Tytuł" : "Title", page.title, characters(s.titleLength)],
        [pl ? "Opis" : "Description", page.description, characters(s.descriptionLength)],
        [
          "Canonical",
          page.canonical,
          !page.canonical
            ? missing
            : page.canonical === page.url
              ? pl
                ? "Ten sam adres"
                : "Self"
              : pl
                ? "Inny adres"
                : "Another URL",
        ],
        [
          "Googlebot",
          page.google?.allow
            ? pl
              ? "Dostęp dozwolony w robots.txt"
              : "Allowed by robots.txt"
            : pl
              ? "Blokada w robots.txt"
              : "Disallowed by robots.txt",
          page.google?.pattern,
        ],
        [
          pl ? "Dyrektywy dla robotów" : "Robots directives",
          [page.robots, ...page.tags.filter((t) => ["robots", "googlebot"].includes(t.name)).map((t) => t.value)]
            .filter(Boolean)
            .join(" · ") || missing,
          page.noindex ? "noindex" : pl ? "Brak noindex" : "No noindex observed",
        ],
        [
          pl ? "Mapa witryny" : "Sitemap",
          listed,
          run.maps?.complete ? (pl ? "Pełny odczyt" : "Complete scan") : pl ? "Częściowy odczyt" : "Partial scan",
        ],
        [pl ? "Język" : "Language", page.lang, "html[lang]"],
        ["Viewport", page.tags.find((t) => t.name === "viewport")?.value, pl ? "Znacznik meta" : "Meta tag"],
        [
          "JSON-LD",
          s.schemaTypes.join(", ") || missing,
          pl
            ? "Błędne wpisy · " + page.schema.invalid
            : page.schema.invalid === 1
              ? "1 invalid entry"
              : page.schema.invalid + " invalid entries",
        ],
        pl
          ? ["Obrazy", s.images.total, `Brak alt · ${s.images.missing}, pusty alt · ${s.images.empty}`]
          : [
              "Images",
              plural(s.images.total, "image"),
              `${s.images.missing} missing alt · ${s.images.empty} empty`,
            ],
      ],
      { limit: 6 },
    )}
    <details class="social"><summary>${pl ? "Podgląd w mediach społecznościowych" : "Social previews"}<span class="meta">Open Graph · X</span></summary>
    ${table(
      pl ? ["Pole", "Wartość", "Źródło"] : ["Field", "Value", "Source"],
      [
        [pl ? "Tytuł Open Graph" : "Open Graph title", og.title, "og:title"],
        [pl ? "Opis" : "Description", og.description, "og:description"],
        [
          pl ? "Obraz" : "Image",
          og.image,
          page.image?.status ? "HTTP " + page.image.status : pl ? "Nie pobrano" : "Not fetched",
        ],
        ["URL", og.url, "og:url"],
        [pl ? "Typ" : "Type", og.type, "og:type"],
        [pl ? "Karta X" : "X card", twitter.card, "twitter:card"],
        [pl ? "Tytuł X" : "X title", twitter.title, card("title")],
        [pl ? "Opis X" : "X description", twitter.description, card("description")],
        [pl ? "Obraz X" : "X image", twitter.image, card("image")],
      ],
      { limit: 0, pl },
    )}</details>
  </section>`;
}

function linkState(link) {
  if (link.error) return "unverified";
  if ([404, 410].includes(link.status)) return "broken";
  return link.final !== link.url ? "redirect" : "reachable";
}

function destinations(page, s, pl) {
  const order = ["broken", "unverified", "redirect", "reachable"];
  const checks = [...(page.linkChecks || [])].sort(
    (a, b) => order.indexOf(linkState(a)) - order.indexOf(linkState(b)),
  );
  const broken = checks.filter((l) => linkState(l) === "broken").length;
  const uncertain = checks.filter((l) => linkState(l) === "unverified").length;
  const { internal, external, nofollow, unnamed, generic } = s.links;
  const counts = pl
    ? `Wewnętrzne · ${internal}, zewnętrzne · ${external}, nofollow · ${nofollow}, bez wyraźnej nazwy · ${unnamed}, ogólne · ${generic}`
    : `${internal} internal · ${external} external · ${nofollow} nofollow · ${unnamed} without a clear label · ${generic} generic`;
  const sample = pl
    ? `Sprawdzono ${checks.length} z ${page.linkCandidates ?? 0} adresów wewnętrznych. Linki zewnętrzne tylko policzono.`
    : `Tested ${checks.length} of ${page.linkCandidates ?? 0} eligible internal destinations. External links were counted only.`;
  return `<section id="destinations" class="review"><h2>${pl ? "Linki" : "Links"}</h2>
    <p>${esc(counts)}</p>
    <p>${esc(sample)}</p>
    ${checks.length ? `<div class="row"><span class="${broken ? "issue" : ""}">${pl ? "Niedziałające · " + broken : broken + " broken"}</span><span>${pl ? "Niezweryfikowane · " + uncertain : uncertain + " unverified"}</span><span>${pl ? "Dostępne · " + (checks.length - broken - uncertain) : checks.length - broken - uncertain + " reachable"}</span></div>` : ""}
    ${
      checks.length
        ? table(
            pl ? ["Tekst linku", "URL", "Odpowiedź", "Wynik"] : ["Link text", "URL", "Response", "Result"],
            checks.map((l) => [
              l.text || (pl ? "Brak nazwy" : "Unlabelled"),
              l.url,
              [...l.trail.map((h) => h.status), l.status].filter(Boolean).join(" → "),
              l.error
                ? (pl ? "Nie ustalono · " : "Unverified · ") + l.error
                : [404, 410].includes(l.status)
                  ? pl
                    ? "Nie działa"
                    : "Broken"
                  : l.final !== l.url
                    ? l.final
                    : pl
                      ? "Dostępny"
                      : "Reachable",
            ]),
            { limit: 3, pl, rowClass: (i) => linkState(checks[i]) },
          )
        : ""
    }
    </section>`;
}

export function pageDetails(run, page) {
  if (!run.signals) return "";
  const pl = run.editorial?.language === "pl";
  return metadata(run, page, pl) + headings(page, run.signals, pl) + destinations(page, run.signals, pl);
}
