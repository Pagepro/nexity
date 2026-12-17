import { esc, plural, table } from "./report-html.mjs";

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
.edit h3{margin:12px 0 0;font-size:26px}
.edit p,.edit .row{margin:0}
.edit dl{grid-template-columns:138px minmax(0,1fr)}
.edit details{margin-top:14px;border:0}
.edit details summary{font-size:13px;color:var(--muted);padding:4px 0}
.edit blockquote{margin:12px 0;padding-left:14px;border-left:1px solid var(--ring);color:var(--muted)}
.edit .tablewrap{margin:16px 0 0;background:var(--bg)}
.edit td{min-width:0}
.edit td:first-child{width:24%}
.edit textarea{margin-top:16px}
.edit .draft p{color:var(--fg)}
.edit .meta{margin:6px 0 16px}
.edit dl{margin-top:18px}
.edits{margin-top:22px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-radius:14px;border:1px solid var(--border);overflow:hidden}
.edits>div{padding:16px 20px}
.edits>div+div{background:var(--card);border-left:1px solid var(--border)}
.edits .copy-label{display:flex;justify-content:space-between;align-items:center;height:30px;font-size:13px;color:var(--muted);margin-bottom:10px}
.edits p{white-space:pre-wrap}
.edits.stacked{grid-template-columns:minmax(0,1fr)}
.edits.stacked>div+div{border:0;border-top:1px solid var(--border)}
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
@media screen and (max-width:920px){.edit .tablewrap{background:transparent}.edit tr{background:var(--bg)}}
@media print{.edits button,.edit textarea{display:none}.edits{overflow:visible}.edit h3{break-after:avoid}}
`;

export const copyEdits = `
document.querySelectorAll("[data-copy]").forEach(button => button.addEventListener("click", async () => {
  const value = document.getElementById(button.dataset.copy);
  const pl = document.documentElement.lang === "pl";
  button.dataset.label ||= button.textContent;
  let copied = false;
  value.hidden = true;
  try {
    await navigator.clipboard.writeText(value.value);
    copied = true;
  } catch {
    value.hidden = false;
    value.select();
    try { copied = document.execCommand("copy"); } catch {}
    if (copied) {
      value.hidden = true;
      button.focus({preventScroll: true});
    }
  }
  button.textContent = copied ? (pl ? "Skopiowano" : "Copied") : (pl ? "Zaznaczono" : "Selected");
  setTimeout(() => {button.textContent = button.dataset.label;}, 2500);
}));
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

function supporting(items) {
  return items.map(({ quote, reason }) => `<blockquote>${esc(quote)}</blockquote><p>${esc(reason)}</p>`).join("");
}

function replacement(fix, i, pl) {
  const data = fix.comparison;
  const lines = [fix.after];
  if (data) {
    const { columns, rows } = data;
    lines.push("", ...[columns, columns.map(() => "---"), ...rows].map((row) => "| " + row.join(" | ") + " |"));
  }
  return `<div class="draft">
    <div class="copy-label">${pl ? "Propozycja" : "Suggested copy"}
      <button type="button" data-copy="text-${i}" aria-live="polite">${data ? (pl ? "Kopiuj z tabelą" : "Copy with table") : pl ? "Kopiuj" : "Copy"}</button>
    </div>
    <p>${esc(fix.after)}</p>
    ${data ? table(data.columns, data.rows) : ""}
    <textarea readonly hidden id="text-${i}" aria-label="${pl ? "Tekst do skopiowania" : "Copy text"}">${esc(lines.join("\n"))}</textarea>
  </div>`;
}

function edit(fix, i, pl) {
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
  return `<article class="edit" id="edit-${i + 1}">
    <div class="row"><span class="tag">${label(priority[fix.priority], pl)}</span>${targets[fix.target]} · ${certainty}</div>
    <h3>${esc(fix.action)}</h3>
    <dl><dt>Problem</dt><dd>${esc(fix.problem)}</dd>
    <dt>${pl ? "Wpływ na czytelnika" : "Reader impact"}</dt><dd>${esc(fix.impact)}</dd></dl>
    ${extra.length ? `<details><summary>${pl ? "Na czym opieram tę ocenę" : "Supporting passages"}</summary>${extra.map((quote) => `<blockquote>${esc(quote)}</blockquote>`).join("")}</details>` : ""}
    <div class="edits${long ? " stacked" : ""}">
      <div><div class="copy-label">${pl ? "Obecnie na stronie" : "Current copy"}</div><p>${esc(fix.before) || (pl ? "Brak" : "Missing")}</p></div>
      ${replacement(fix, i, pl)}
    </div>
    <dl><dt>${pl ? "Kto i gdzie" : "Owner and location"}</dt><dd>${pl ? "Redakcja" : esc(fix.owner)} · ${pl && fix.location.startsWith("Page ") ? targets[fix.target] : esc(fix.location)}</dd>
    <dt>${pl ? "Jak sprawdzić" : "Verify"}</dt><dd>${esc(fix.verify)}</dd></dl>
  </article>`;
}

export function suggestedEdits(review) {
  if (!review?.fixes.length) return "";
  const pl = review.language === "pl";
  return `<section id="edits"><h2>${pl ? "Proponowane zmiany" : "Suggested edits"}</h2>
  <p class="meta">${pl ? "Propozycje AI do akceptacji. Przy każdej znajdziesz podstawę oceny i sposób sprawdzenia zmiany." : "AI drafts for approval. Each includes the basis for the recommendation and a way to verify the change."}</p>
  ${review.fixes.map((fix, i) => edit(fix, i, pl)).join("")}</section>`;
}

export function editorial(review) {
  if (!review) return "";
  const { intent, quality, needsEvidence } = review;
  const pl = review.language === "pl";
  const source = pl
    ? { user: "Twoja fraza", "search-console": "Search Console", inferred: "Fraza wywnioskowana z treści" }
    : { user: "Provided by you", "search-console": "Search Console", inferred: "Inferred from the page" };
  const fit = pl
    ? { aligned: "Zgodna", partial: "Częściowo zgodna", mismatch: "Rozbieżna" }
    : { aligned: "Aligned", partial: "Partial match", mismatch: "Mismatch" };
  return `<section id="intent" class="review">
    <h2>${pl ? "Intencja wyszukiwania" : "Search intent"}</h2>
    <div class="query">${esc(intent.query)}</div>
    <div class="meta"><span class="tag">${fit[intent.fit]}</span> ${source[intent.source]} · ${pl ? "Ocena AI" : "AI assessment"}</div>
    <div class="prose"><p>${esc(intent.task)}</p></div>
    ${supporting([intent])}
  </section>
  <section id="quality" class="review">
    <h2>${pl ? "Jakość treści" : "Content quality"}</h2>
    <p>${esc(quality.assessment)}</p>
    ${quality.strengths.length ? `<h3>${pl ? "Co zachować" : "What works"}</h3>${supporting(quality.strengths)}` : ""}
    ${quality.gaps.length ? `<h3>${pl ? "Gdzie brakuje odpowiedzi" : "Where readers may get stuck"}</h3>${supporting(quality.gaps)}` : ""}
    ${needsEvidence ? `<h3 id="needs-evidence">${pl ? "Co trzeba najpierw ustalić" : "Evidence still needed"}</h3><p>${esc(needsEvidence)}</p>` : ""}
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
    ${table(pl ? ["Element", "Odczytana wartość", "Szczegóły"] : ["Signal", "Observed value", "Detail"], [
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
        : ["Images", plural(s.images.total, "image"), `${s.images.missing} missing alt · ${s.images.empty} empty`],
    ])}
    <h3>${pl ? "Podgląd w mediach społecznościowych" : "Social previews"}</h3>
    ${table(pl ? ["Pole", "Wartość", "Źródło"] : ["Field", "Value", "Source"], [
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
    ])}
  </section>`;
}

function headings(page, s, pl) {
  return `<section id="outline" class="review"><h2>${pl ? "Struktura nagłówków" : "Heading structure"}</h2>
    <p>${s.headingCounts.map((n, i) => "H" + (i + 1) + " × " + esc(n)).join(" · ")}</p>
    <details><summary><span class="name">${pl ? "Lista nagłówków" : "Heading outline"}</span><span class="meta">${pl ? page.headings.length : plural(page.headings.length, "heading")}</span></summary>
    ${table(
      pl ? ["Poziom", "Tekst", "Obszar"] : ["Level", "Text", "Region"],
      page.headings.map((h) => [
        "H" + h.level,
        h.text || (pl ? "Pusty" : "Empty"),
        [h.region, h.srOnly && (pl ? "tylko dla czytników" : "screen reader only")].filter(Boolean).join(" · "),
      ]),
    )}
    </details></section>`;
}

function destinations(page, s, pl) {
  const checks = page.linkChecks || [];
  const { internal, external, nofollow, unnamed, generic } = s.links;
  const counts = pl
    ? `Wewnętrzne · ${internal}, zewnętrzne · ${external}, nofollow · ${nofollow}, bez wyraźnej nazwy · ${unnamed}, ogólne · ${generic}`
    : `${internal} internal · ${external} external · ${nofollow} nofollow · ${unnamed} without a clear label · ${generic} generic`;
  const sample = pl
    ? `Sprawdzono ${checks.length} z ${page.linkCandidates ?? 0} możliwych adresów wewnętrznych. Audyt treści obejmuje jedną stronę. Linki zewnętrzne tylko policzono.`
    : `Tested ${checks.length} of ${page.linkCandidates ?? 0} eligible internal destinations. Only the requested page was audited. External links were counted only.`;
  return `<section id="destinations" class="review"><h2>${pl ? "Linki" : "Links"}</h2>
    <p>${esc(counts)}</p>
    <p>${esc(sample)}</p>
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
