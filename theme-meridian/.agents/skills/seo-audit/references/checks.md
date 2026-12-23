# Evidence and interpretation

## Reading a run

The HTML report is grouped by issue and repair. JSON findings keep one key per rule, source URL and relevant target. The evidence file has one record per attempted URL, with redirects, header directives, tag positions, links and anchors, heading hierarchy, schema observations, and any supplied document or search signals. Report a crawl gap even on a run with zero findings.

The crawler follows at most eight redirect hops on the exact origin. A redirect to a new host is unverified. It reads up to 20 sitemap files, 4 MB per response, and skips administrative paths, downloads, arbitrary query combinations and URLs with common credential parameters. It accepts plain XML sitemaps and indexes. Compressed maps, unusual XML, bot challenges and client-rendered pages may require a separate check. It stops sending requests after a 429. Use the agreed page budget and allow the server time to recover before retrying.

When a sitemap or index contains invalid or restricted URLs, the audit keeps the usable entries. Check `maps.rejected` in `findings.json` for the total and `maps.files` for counts by file. A partial read can confirm that a URL is listed. It cannot establish that a URL is missing.

An empty `Allow` or `Disallow` separates agent groups without restricting any path. Each `X-Robots-Tag` header has its own agent scope. A global `noindex` still applies after a separate header addressed to another bot.

## Single-page coverage

Only the selected URL receives a full audit. Read the heading outline in context. The hierarchy check looks for skipped levels in body headings. Review title and description lengths against the 60 and 160 character editor guides. The social preview shows which X card fields use Open Graph values. Missing article properties in JSON-LD are prompts to review the published facts.

The default link sample uses GET for up to ten distinct same-origin destinations, starting with the body. Set `--link-limit=0` to skip this step or raise the limit to 30. The sample respects robots rules and skips external links, downloads, nofollow links, query strings and sensitive paths. A 404 or 410 is evidence of a broken link. Inspect timeouts, redirects and unexpected responses separately. The audit records responses without adding these pages to the crawl or comparing their content.

For [editorial review](editorial.md), use the normalized article or main text when available. Check the extraction against the page before reporting an omission. Do not infer cross-page uniqueness from a single page.

For a site audit, links without an observed path from the home page are candidates for review. Check rendered navigation and pagination before calling a page orphaned. A single shared footer defect is one repair with several source URLs.

## Optional data

- `--rendered=dom.json` takes an object mapping exact final URLs to the corresponding rendered HTML strings. Use a fresh, public, signed-out browser session. Never save a private draft, cookie or account page. The CLI compares metadata and uses rendered content for page checks. It preserves any initial noindex. If a result is ambiguous, inspect the DOM and full HTTP response, including [streamed metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata#streaming-metadata). The lightweight reader is not a browser.
- `--search=search.json` accepts a JSON array or `{"rows":[...]}`. Use one reporting window with dimensions page, optionally followed by query. Each row has `keys: [pageURL, query]` or `url` and optional `query`, with numeric `clicks` and `impressions`. For URL Inspection append rows with `url` and `inspectionResult.indexStatusResult`. Save only fields needed for analysis. Never add a page total to its query breakdown. State the dates and any sampling. The CLI prioritizes by impressions within a severity and considers up to 25 supplied queries per URL. [URL Inspection](https://developers.google.com/search/blog/2022/01/url-inspection-api) describes an earlier crawl. Check its date before attributing a difference to a live defect.
- `--preview=https://preview.example.com` takes a second origin, alongside `--site` or `--page` for the public deployment. Compare corresponding important paths first. Distinguish intended preview restrictions, blocked requests and indexable preview pages. If the preview denies crawling, leave its HTML unverified. A production alias can share production settings.

## Priorities

- **High** covers a likely loss of access or an exclusion on a priority page. Confirm intent, response status, canonical and robots together. [Blocking crawl can hide noindex from Google](https://developers.google.com/search/docs/crawling-indexing/block-indexing). A sitemap entry is a [weaker signal than a redirect or canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).
- **Medium** covers concrete technical issues. Inspect at least two examples before blaming a shared template. Verify whether a failed link belongs to navigation, editorial copy or a CMS reference.
- **Review** flags a question for an editor or developer. Keep social previews, accessibility and Markdown delivery separate from Google indexing. Empty alt text may be appropriate for decorative images.

For editorial checks, read the full relevant content beyond the short evidence excerpt. Identify the visitor's task from the title, H1, introduction, headings and main action. Compare the search query and page promise with the answer. Quote the specific mismatch, suggest a replacement based only on published facts, and check if another page serves a distinct audience or stage. Shared queries alone do not prove cannibalization. Treat character counts as editing guidance. Google truncates [titles](https://developers.google.com/search/docs/appearance/title-link) and [snippets](https://developers.google.com/search/docs/appearance/snippet) according to available space.

## Overall assessment

The score describes the evidence collected in this run. It cannot predict traffic or Google rankings. Without an observed HTML page the rating is unavailable. The technical score for one page is recalculated when its editorial review is attached. Site scores use the technical crawl, with the editorial review of selected pages shown separately.

Start at 100. Count only the largest deduction per area (access and indexing, internal links, metadata, page structure, content and intent). A local issue costs 10 points. A high priority issue, a broken link from a priority page or a mismatch with an explicit target query costs 25. A production access blocker on a priority page or across the site costs 60. A sitemap listing alone cannot confirm the intended crawl policy. Review flags, hypotheses about edits and optional edits have no penalty. Repetition describes the reach of a fix.

Strong is 100, Good is 80–99, Needs attention is 50–79 and Critical is 0–49. Without an access blocker the minimum is 50. Compare scores only across matching scopes. Review coverage and unverified changes alongside any difference. Unchecked links and skipped pages remain unknown.

## Verification

Repeat the original command with fresh exports and `--verify=<run>/findings.json`. Use the same origin, scope, profile, environment and preview. Preserve the same priority and intentional exclusion paths unless the owner changed them. A timeout, inaccessible page or skipped check cannot confirm a repair. Review the linked targets and verify any site-wide effect before closing a task. A prior unverified finding is carried forward to the next comparison.

Verification tracks duplicate titles, descriptions and page text by rule and source page. If one page leaves a group, the remaining matches stay open. Only a complete crawl can confirm that a value is unique. A canonical check follows the source page, and an alternate check follows the source page and language code. Changing the destination keeps the issue open until the new destination passes the check. If the crawler cannot check it, the finding stays unverified.

For a single page, verification reuses the target query and link limit unless overridden. It compares technical findings only. Read the new snapshot and complete a fresh editorial review. Check the previous drafts against the new text yourself.
