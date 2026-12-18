const restricted =
  /\/(?:admin|api|_next|wp-admin|wp-json|wp-login|account|auth|oauth|session|log[-_]?(?:in|out)|sign[-_]?(?:in|out|up)|register|password|reset|verify|confirm|activate|unsubscribe|subscribe|delete|remove|cancel|cart|add-to-cart|checkout|payment|download|export)(?:[./_-]|$)/i;
const pathOf = (url) => new URL(url).pathname.replace(/\/+$/, "");

function navigation(url, origin, excluded) {
  const target = new URL(url);
  if (target.origin !== origin || target.search || excluded.has(pathOf(url))) return false;
  const path = target.pathname;
  if (path.includes("//") || /%[0-7][a-f0-9]/i.test(path)) return false;
  try {
    const decoded = decodeURIComponent(path).normalize("NFKC");
    return /^\/[\p{L}\p{M}\p{N}/_-]*(?:\.html?)?$/iu.test(decoded) && !restricted.test(decoded);
  } catch {
    return false;
  }
}

function missing(status) {
  return status === 404 || status === 410;
}

function inconclusive({ error, status, type }) {
  if (error || missing(status)) return error;
  if (status !== 200) return "HTTP " + status;
  if (type !== "text/html" && type !== "application/xhtml+xml") return "non-HTML response";
}

export async function probeDestinations(context, page, { origin, exclude, linkLimit = 0 }) {
  page.linkChecks = [];
  page.linkCandidates = 0;
  const excluded = new Set(exclude.map(pathOf));
  if (
    page.noindex ||
    page.nofollow ||
    page.doc?.nofollow ||
    page.excluded ||
    excluded.has(pathOf(page.url)) ||
    (page.requested && excluded.has(pathOf(page.requested)))
  )
    return;

  const eligible = new Map();
  for (const body of [true, false]) {
    for (const link of page.links) {
      const { url, region, nofollow, download } = link;
      if ((region === "body") !== body || region === "form" || nofollow || download || eligible.has(url)) continue;
      if (url === page.url || url === page.requested || !navigation(url, origin, excluded)) continue;
      if (context.permits(url)) eligible.set(url, link);
    }
  }
  page.linkCandidates = eligible.size;
  let redirectsLeft = 4;
  for (const { url, region, text } of eligible.values()) {
    if (page.linkChecks.length >= linkLimit) break;
    const start = context.network.count();
    let stopped;
    const permits = (next) => {
      if (context.network.count() > start + redirectsLeft) stopped = "link request limit";
      else if (!navigation(next, origin, excluded)) stopped = "path policy";
      return !stopped && context.permits(next);
    };
    const result = await context.network.visit(url, permits);
    redirectsLeft -= Math.max(0, context.network.count() - start - 1);
    const { status, type, final, trail } = result;
    const error = stopped || inconclusive(result);
    page.linkChecks.push({ url, region, text, status, type, final, trail, error });
    if (status === 429 || error === "rate limited" || error === "request limit") break;
  }
}

export function checkDestinations(test, page) {
  for (const link of page.linkChecks || []) {
    if (inconclusive(link)) continue;
    const trail = [...link.trail, { url: link.final, status: link.status }];
    test(
      "broken-link",
      missing(link.status),
      "medium",
      "Broken internal link",
      link.region + " · " + link.text + " → " + trail.map((hop) => hop.status + " " + hop.url).join(" → "),
      "Editor",
      "Check the destination and update the link in the page or shared navigation.",
      "Follow the link again and confirm that the intended page loads.",
      link.url,
    );
  }
}
