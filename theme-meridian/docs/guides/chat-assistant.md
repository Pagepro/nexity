# Chat assistant

A chat bar on every page that answers questions from the published site. It is
optional and off by default.

## Switching it on

1. Create a key in Vercel → **AI Gateway** and set `AI_GATEWAY_API_KEY` in
   `web/.env.local` and in the Vercel project, then redeploy: pages are static,
   so the bar appears with the next build.
2. That is all. With no "Chat assistant" document in the dataset the chat runs on
   the defaults in `web/src/lib/chat/default-config.ts`.

Without the key nothing is rendered and `/api/chat` answers 503
(`lib/chat/is-configured.ts`). The key is the switch on purpose: a model call is
billed, so a fresh clone or a preview deploy never makes one by accident. The
Studio has a second switch (**Chat assistant → Status**) for hiding it without
touching the environment.

Both switches hold on the server: `/api/chat` and `/api/chat/lead` answer 503 while
either is off. If the Studio document cannot be read, the chat stays off until the
next successful read (an editor may have disabled it). A document that does not exist
yet is different: the chat runs on the defaults in `lib/chat/default-config.ts`.

On a deploy locked with `HTTP_BASIC_AUTH` the chat, its form and `/api/search-index`
ask for the same password as the pages (`passwordChallenge` in `lib/authentication.ts`;
the proxy does not cover `/api`), and the search index is not stored in a shared cache.

`AI_CHAT_MODEL` (`provider/model`, a Vercel AI Gateway id) overrides the model
picked in the Studio.

## What an editor controls

**Chat assistant** in the Studio sidebar (singleton `chatAssistant`):

- name, subtitle, placeholder, welcome message, model;
- starter questions: a default set, and sets per page (`/pricing` also covers
  `/pricing/…`);
- voice and guardrails, added to the assistant's instructions;
- verified facts: statements it repeats as written (security, trial, onboarding);
- the heading and description of the demo request card.

Any field left empty falls back to its default. The defaults are Meridian's
canon from `BRAND.md`: a project replaces `default-config.ts` with its own facts
when it replaces `BRAND.md`.

**Unanswered questions** lists what visitors asked that the site does not cover.

## How it answers

`POST /api/chat` (`web/src/app/api/chat/route.ts`) streams a reply from the model
with ten tools. The model is told to call a tool before it states a fact, and
each tool reads published content only (`fetchPublished`, with the page's cache
tags, so a publish updates the chat when it updates the page).

| Tool | Reads | Card |
|---|---|---|
| `getPricingAndEstimate` | the Pricing block on `/pricing`; picks the plan whose seat limit holds the team | insight: price, seats used, a year under monthly and annual billing; without a team size, the plans as bars |
| `findCaseStudies` | case studies and their metrics | insight: the best match, its first metric large, a "47 → 32" metric as before and after bars |
| `checkIntegrations` | the Integrations library | insight: "3 of 4" of the tools asked about, then found and not found |
| `getIndustryBenchmarks` | the benchmark records of the active quarter, as the benchmark pages show them | insight: one industry's days to close, its change in a year, win rate, deal value, stakeholders and sample, with a link to its page; without an industry, every industry as bars |
| `getVerifiedFacts` | the facts in the Studio document | fact and badges |
| `searchSiteKnowledge` | every page through its Markdown version (`loadMarkdown`), plus blog posts and podcast episodes | source links |
| `offerDemoHandoff` | nothing | the demo request form |
| `logContentGap` | nothing; writes an "Unanswered question" | a note |
| `suggestFollowUps` | nothing | no card: up to three next questions as chips under the answer |
| `summariseForTeam` | the tool results already in the conversation | a summary to copy or open in an email, with links to the pages it came from |

### Insight cards

A card that reports a number is an insight card (`isInsight` on `CardShell`, chart
pieces in `ui/chat/insight-parts.tsx`). Every number on it is computed on the server
from the tool's data (`lib/chat/pricing.ts`), never written by the model, so the card
and `/pricing` cannot disagree. A chart only appears when the data supports it: the
year comparison needs two numeric prices, the seat meter a seat limit in the plan's
feature list, the before and after bars a metric written as `47 → 32`.

### What the model knows about the visitor's place

Each question carries the path, the heading of the section in the middle of the
screen (`ui/chat/page-context.ts`) and the page's Markdown version in the system
prompt, cut at `CHAT_LIMITS.pageCharacters`. Text a visitor selects in the page
content gets an "Ask about this" button (`ui/chat/selection-ask.tsx`); the selection
travels as a quoted first line of their message (`withQuote` in `ui/chat/utils.ts`).

### Demo sites

A showcase with no sales inbox can set `CHAT_DEMO_FORM=true`. The demo form then
completes with a confirmation that says nothing was sent, and no email goes out even
when the Resend variables are set. Leave it unset on a live site: without it, a form
that cannot send says so.

### Header search

With the chat on, the search icon in the header opens the panel (the same as ⌘K), and
the panel's field is a search field too: as the visitor types, a "Jump to" list shows
up to four pages whose title, category or description match, above an option to ask
the question. Arrow keys move through the list, Enter picks, Escape clears the field.

The list comes from `GET /api/search-index` (`SearchIndexQuery`): every published page,
listing, case study, post and episode that is not marked "no index", with its public
path. The panel loads it once when it first opens and matches in the browser
(`filterSearchIndex` in `lib/search/search-index.ts`), so typing sends no request and
calls no model. Without the chat, the icon is the search link set on the Header
document, and it is hidden when that link is empty.

The header button and the chat bar are separate chunks, and the bar loads after the
first interaction, which the press on the icon can be. `ui/chat/open-request.ts`
keeps the request until the bar mounts.

### The summary

"Summarise for my team" appears after two answers. The model fills the title and the
points; the source links are collected on the server from the earlier tool results
(`lib/chat/sources.ts`) and checked to be site paths. Nothing is emailed by the
site: "Open in email" is a `mailto:` link, so no address is collected.

Pages are searched through their Markdown twin (`docs/guides/markdown-for-agents.md`),
so a new section type is searchable once it has a Markdown serializer, with no
change here.

### Adding a tool

1. Add its output type to `ChatToolOutputs` in `web/src/lib/chat/types.ts`.
2. Typecheck now fails in three places until each has the tool: the `tools`
   object in the route, `TOOL_LOADING_LABELS` (`ui/chat/constants.ts`) and
   `CARDS` (`ui/chat/tool-cards.tsx`).
3. Put a new GROQ query in `sanity/lib/queries/chat-knowledge.ts` with
   `defineQuery` and run `pnpm --filter @meridian/web ts:typegen`.

## What is stored where

- **The conversation** lives in the browser tab. Nothing is saved on the server,
  and a reload starts a new one.
- **A demo request** is emailed through Resend (the Form section's
  `RESEND_API_KEY`, `CONTACT_FORM_RECIPIENT_EMAIL`, `CONTACT_FORM_FROM_EMAIL`)
  with a summary of the chat. Contact details are never written to the dataset.
  Without those variables the form says the request was not sent.
- **An unanswered question** is written to the dataset as a `chat-gap` document,
  only when `SANITY_API_WRITE_TOKEN` is set. Emails, phone numbers and API tokens
  are replaced first (`lib/chat/redact-pii.ts`). It is created as a draft and the
  Studio removes Publish for the type: an anonymous query cannot read `drafts.*`,
  so the question stays private on a public dataset. Without the token the
  assistant still says the site does not cover it, and saves nothing.

## Cost and abuse

Every question is a billed call that any visitor can make.

- **Bot check.** On Vercel both routes run the BotID check the Form section uses
  (`lib/bot-check.ts`). It fails open, like the form.
- **Limits in code** (`lib/chat/limits.ts`): 30 messages and 120,000 characters
  per request, four model steps per answer, 30 seconds.
- **Rate limit and budget** are not in code: a Vercel WAF rule on `/api/chat` and
  a budget on the AI Gateway key. `docs/guides/before-release.md` → 8.6.

## Client code

The bar is not in the server HTML. `ui/chat/chat-lazy.tsx` loads it after the
first interaction (`DeferUntilInteraction`), and the conversation panel with the
AI SDK loads on the first question (`chat-dock.tsx`). A page that nobody chats on
pays for neither. Measured on a production build (gzip): no new chunk in the
page's initial JS, 4.4 KB for the bar (with the selection button) after the first
interaction, about 110 KB for the panel and the AI SDK on the first question (measured
before the insight cards and the summary card were added). The bar hides while the cookie banner or the mobile menu is
open. Below `md` the bar is a single "Ask" button, because the panel it opens fills the
screen and is where the visitor types. From `md` up it is a text field, and a close
button on its corner (shown on hover and on keyboard focus) shrinks it to that button.
