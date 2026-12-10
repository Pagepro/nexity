# Brand

This file is **who Meridian is and what it says**: the company, its audience, its
voice, its messages, its product facts and the invented world every page reuses.
`DESIGN.md` is how it looks. Together they are the base any person or AI agent
reads before writing copy, building a section, filling a fixture or seeding content.

Meridian is the reference brand of this starter: a fictional B2B SaaS whose content
is demo material (see `AGENTS.md` → "This repo is a TEMPLATE"). Work on the site
treats it as a real company with a consistent invented world, and never presents
its customers, quotes or numbers as real companies or results. A real project
replaces this file section by section, keeping the headings.

> **Using Impeccable?** It keeps its product record in `PRODUCT.md`. On first run
> its `init` interview reads this file and writes `PRODUCT.md` from it. That file is
> derived: when the two disagree, **this file wins**, and a change made here is
> carried over to `PRODUCT.md`, not the other way round.

## Platform

web

## Who we are

**Mission.** Help revenue teams stop arguing from anecdotes and act on the deal
record.

**What Meridian does.** Meridian is a revenue intelligence platform that connects a
company's CRM, sales call recordings and marketing content into one signal: why
deals are won or lost, which content actually closes pipeline, and which accounts
are about to churn. Success is a team that sees risk weeks before a renewal and
knows which asset to send next.

**Positioning.** Meridian generates the data other tools only chart. BI dashboards
plot what the CRM already holds; Meridian produces the win/loss reasons, the
content-to-pipeline attribution and the churn signals from calls, surveys and
content touches, then ships the revenue views built in. Setup is days, not months:
native two-way connectors, no engineering.

## Audience

- **Primary:** revenue leaders in B2B SaaS (CRO, VP Sales, Head of RevOps) who are
  losing deals they expected to win and cannot say why. They arrive from search, a
  referral or a podcast mention, on a laptop between meetings, and decide in a few
  minutes whether this is worth a demo. Success for the site: a booked demo or a
  started free trial.
- **Secondary:** content and marketing leads who need to prove which content moves
  pipeline. Same decision, same CTAs.
- **Not the audience:** the agency team and clients evaluating the starter itself.
  They read `README.md` and `docs/FEATURES.md`, not this file.

## Personality

Meridian sounds like the best RevOps lead the reader has worked with: has the
numbers, says what they mean, and moves on.

| Meridian is | Meridian is not |
|---|---|
| **Direct**: the outcome first, the reasoning after | Breathless: no hype, no "game-changing" |
| **Evidence-led**: a number, an account, a call | Vague: no "insights", "synergies" or "unlock value" without a noun attached |
| **Calm about bad news**: a lost deal is data, not a crisis | Alarmist: no fear-selling about missed quotas |
| **Peer to the reader**: talks to a CRO as an operator | Lecturing: never explains what a pipeline is |
| **Dry, occasionally wry**: one light line per page at most ("Your pipeline shouldn't feel like a desert") | Jokey: no puns in headings, no emoji |

## Voice and tone

**Rules**

1. **Plain, confident, specific.** Numbers over adjectives. Name the account, the
   rep, the stage.
2. **Short.** Headlines under ten words. One idea per sentence. A paragraph is two
   or three sentences.
3. **Active and second person.** "You see which deals are at risk", not "Deals at
   risk can be identified".
4. **No exclamation marks.** No "revolutionary", "seamless", "cutting-edge",
   "leverage", "empower", "next-generation", "AI-powered" as a headline claim.
5. **Sentence case** in headings and buttons. CTA labels are verbs: "Book free demo",
   "Start free trial".
6. **Claims carry their proof.** A figure is followed by its source or scope (see
   the footnote under the homepage stats).

**Tone by context**

| Context | Tone |
|---|---|
| Hero and page headlines | Blunt, outcome-first, a little provocative ("Stop guessing why you lose deals") |
| Feature and section copy | Concrete and procedural: what it does, what you see, how fast |
| Case studies and testimonials | The customer's words, a before/after number, no superlatives added by us |
| Blog and podcast | Practitioner voice, opinions allowed, still no hype |
| Pricing, FAQ, legal, errors | Neutral and exact. Answer first, no persuasion |

**Examples**

| Write | Not |
|---|---|
| See why you lost the Acme renewal, two weeks before it closed. | Unlock powerful AI-driven insights into your revenue. |
| Connect Salesforce and get your first win/loss report in under 24 hours. | Seamless integrations that empower your team! |
| Three of your top ten assets have never touched a closed deal. | Revolutionize your content strategy. |

**Vocabulary**

- **Use:** deals, pipeline, win/loss, signals, champion, renewal, board pack, at-risk,
  stage, rep, account, attribution, forecast.
- **Avoid:** insights (alone), solution, synergy, journey, unlock, supercharge,
  10x, best-in-class, world-class.

## Messaging

- **Tagline:** Stop guessing why you lose deals.
- **One-liner:** Meridian shows revenue teams why deals are won or lost and which
  content moves pipeline.
- **Elevator pitch:** Your CRM tells you what happened, not why. Meridian reads
  your calls, surveys and content touches, and turns them into win/loss reasons,
  content-to-pipeline attribution and churn signals. Connect your CRM in days and
  get your first win/loss report in under 24 hours.
- **Key messages** (one per surface, see Principle 2):
  1. **Know why you win and lose.** Win/loss reasons from the deal record, not from
     rep memory.
  2. **Prove which content closes.** Attribution from asset to pipeline, so
     marketing makes more of what works.
  3. **See risk before the renewal.** Churn and deal-health signals weeks ahead.
  4. **Live in days.** Native two-way connectors, no engineering project.
- **Primary CTAs:** "Book free demo" and "Start free trial", the same pair everywhere.
  One exception: a paid campaign landing page (see below).
- **Boilerplate:** Meridian is a revenue intelligence platform for B2B SaaS revenue
  teams. It connects CRM, call recordings and marketing content to explain why deals
  are won or lost, which content drives pipeline and which accounts are at risk.

## Paid campaign landing pages

A page a paid ad points to (LinkedIn, Google). It keeps the ad's promise and asks
for one thing. Layout and imagery: `DESIGN.md` → "Hero" and "Campaign landing page".

- **Match the ad.** The hero headline is the ad's headline, without the final
  period. The first sentence under it picks up the promise from the ad's body.
- **One CTA.** The button label is the ad's CTA, word for word ("Book a demo"),
  and it is the only CTA in the page body. It replaces the usual pair on this page
  only; the header and footer keep theirs.
- **The CTA scrolls to a form on the same page**, never to another page. Repeat it
  in the hero, after the proof and at the form.
- **One audience, one promise.** Write for the audience the ad targets and cover
  only the capability the ad names (key message 1, 2, 3 or 4), not the product.
- **Order:** promise → how it works (one section) → proof from one customer
  (numbers, quote, link to the case study) → objections (FAQ) → form.
- **Pick the case study from the ad.** Decide which key message the ad promises,
  then take the case study listed for it in "Evidence on hand". With several, take
  the one whose headline number says what the ad's headline says. With none, stop
  and ask; don't bend another customer's story to fit.
- **Proof comes from what exists.** Numbers and the quote come from one case study,
  and every number carries a label that says whose it is ("attributed pipeline at
  Clearpath"). FAQ answers are copied from existing pages, not rewritten. No
  supporting document, no claim.
- **The case study link is an internal reference**, never a typed URL.
- **Short form.** Hide every optional field the schema lets you hide; the copy
  beside it says what happens after sending.
- **Out of sight.** Slug under `lp/`, `metadata.noIndex` on, not in navigation.
- **Not a second homepage.** A different section order, and no section copied
  whole from the homepage.

## Name and logo

- Name **Meridian**, always one word, capital M, never "MeridianAI" or all caps.
- The globe mark and wordmark live in `web/public/meridian-logo.svg` and the Sanity
  site logo. Placeholder brand: a real project renames it (see `AGENTS.md`).
- Colour, type, clear space and every other visual rule: `DESIGN.md`.

## Product facts

**Operating context**

- The site's product screens are HTML mocks of the Meridian app (sidebar, metrics
  strip, performance trend, content attribution, at-risk deals, intelligence feed),
  generated with `tools/product-mocks/` and uploaded to Sanity as PNGs.
- Content is CMS-driven (Sanity). Pages are built from the section types listed in
  `docs/FEATURES.md`; listing pages (blog, case studies, podcast) follow the
  listing-page pattern in `AGENTS.md`.
- Main navigation: Features, Solutions, Enterprise, Resources (Blog, Podcast, Case
  Studies), Pricing, plus Search, Login and "Start free trial". The footer repeats
  Resources with Podcast, Documentation and Changelog.

**Capabilities and claims**

- Capabilities named on the site: Win/Loss Intelligence, Content Attribution,
  Conversation Intelligence, Pipeline Signals, Revenue Dashboards, Integrations
  (40+ connectors: Salesforce, HubSpot, Pipedrive, Slack, Zoom, Microsoft Teams,
  Gong, Snowflake, BigQuery, Segment, Marketo, Intercom …). Personas: Sales,
  Marketing, RevOps.
- The connectors are real tools, named and shown with their logos: a buyer
  recognises them, and the logos carry the integrations design. They are the one
  exception to the invented world. Name a tool only as something Meridian
  connects to, never as a customer, a partner or a source of a quote or a number.
  The product mocks (`tools/product-mocks/`) and the Sections Gallery fixtures
  still show invented connectors (Cumulo, Harborline, Relay …) from before this
  rule. They are not wrong, and nobody has redrawn them yet.
- Trust claims used: SOC 2 Type II, GDPR ready, SSO/SAML, 99.9% uptime. The last
  two are Enterprise only and carry "(Enterprise)" wherever no plan is named.
- Scale claims used (Features page): 2,400+ revenue teams, $4.2B pipeline
  influenced, 40+ integrations, 9.1/10 satisfaction. Outcome deltas (+43% win rate,
  2.4× pipeline from content) live on the homepage.

**Open decisions**

- Whether the podcast has its own player or links out (decided per surface).

**Canon**

These facts are stated on more than one page. Every page, fixture and seed file
gives the same value. `/pricing` is the source of truth for plans, the case study
for a customer's numbers. Change a value here first, then everywhere it appears
(`git grep` the old value, and search the dataset).

- **Plans.** Starter $49/mo ($39 billed annually), 3 seats, win/loss reporting,
  single-touch attribution, 5 dashboards, 90-day history. Growth $249/mo ($199),
  10 seats, multi-touch attribution, pipeline influence and forecasting,
  Conversation Intelligence, Pipeline Signals with alerts in Slack, warehouse
  sync. Enterprise custom, unlimited seats, custom attribution,
  SSO/SAML and SCIM, US or EU data residency, dedicated CSM, 99.9% uptime SLA.
  Annual billing saves 20%. SOC 2 Type II is on every plan.
- **Trial.** Starter and Growth have a 14-day free trial, no credit card.
  Enterprise gets a tailored proof of concept.
- **Integrations by plan.** Every plan: the CRMs (Salesforce, HubSpot,
  Pipedrive) plus Marketo, Notion and Intercom. Growth and Enterprise add calls
  and messaging (Slack, Zoom, Microsoft Teams, Gong, Outreach), data and BI
  (Segment, Looker, Zapier) and the warehouses Snowflake and BigQuery. Enterprise
  adds Redshift and custom connectors. There are three CRMs; Outreach is a
  comms tool. The `/pricing` table and the `/features` grid use these groups.
- **Compliance wording.** "SOC 2 Type II certified" and "GDPR ready", never
  "GDPR compliant".
- **Scale.** 2,400+ revenue teams are customers. "200+ mid-market customers in
  the US and UK, 2023–2025" is the sample behind the homepage averages (43% win
  rate, 2.4× pipeline from content, 11 days faster cycle, 94.5% retention). No
  single customer reuses those four numbers as its own result.
- **Time to value.** Connecting the CRM takes under 30 minutes. The first
  win/loss report arrives within 24 hours. Full onboarding, with call and content
  sources connected, takes a few days, never "about a day".
- **Churn signal.** At-risk accounts are flagged 21 days before renewal on
  average. "21 days" is never the length of the silence that triggers the flag.
- **Customers.** Nanodea: Sarah Mitchell, VP of Sales; Rachel Moreno, CRO; win
  rate 38% to 54% (42%). Finmo: Dana Whitfield, CRO; cycle 47 to 32 days (32%).
  Clearpath: Priya Raman, Head of Marketing; attributed pipeline 2× in 90 days.
  Orionbo: Marcus Bell, VP Customer Success; Priya Natarajan, VP Marketing;
  Michael Vidga, Head of Demand Generation. Starlight: Lena Hartmann, RevOps
  Lead; win rate +37%. Geoaura: James Okafor, Head of Marketing; revenue +31%
  quarter over quarter. Buzzsnap: Tom Okafor, Head of Sales. Revahub: Hannah
  Lindqvist, VP Finance. Dashstar: David Kim, Content Lead; Ingrid Halvorsen, VP
  Revenue Operations; the $680K ROI calculator is Dashstar's.
- **Meridian staff.** Mark Richards, Head of Revenue Research and podcast host;
  Priya Nair, Principal Analyst; Sarah Chen, VP of Sales Strategy; Marcus Webb,
  Content Lead; Marcus Johnson and Emily Rodriguez, account executives. One
  person holds one job at one company.
- **Podcast.** The Deal Record: every other Tuesday, about 35 minutes. Episode
  dates are Tuesdays. Its email list (1,900+) is separate from the weekly
  Thursday newsletter (4,200+).

## The invented world

Binding for all copy, fixtures and seed data:

- **Accounts:** Acme Corp, TechStart, Global Finance Ltd, HealthTech Pro, RetailMax.
- **Reps:** Sarah Chen, Marcus Johnson, Emily Rodriguez, David Kim.
- **Customers:** Dana Whitfield, CRO at Finmo, and the testimonial authors in Sanity.
- **Logo row:** Orionbo, Revahub, Starlight, Buzzsnap, Dashstar.
- **Case study customers:** Clearpath, Finmo, Geoaura, Nanodea, Orionbo, Starlight.
  Each has a logo in Sanity in the logo-row style; a new invented customer gets one
  before its case study is published (`DESIGN.md` → "Customer logos").

New content reuses these or adds names in the same register. Never a real company
as a customer, never a real person. The only real names are the integrations
(see Product facts).

**Real on purpose.** Four things on the demo site are deliberate, and an audit
must not report them as contradictions or try to "fix" them:

- Integrations name real tools (Salesforce, HubSpot, Slack …) and use their
  logos. Customers, people, quotes and numbers stay invented.
- On the live demo (meridian.nexity.build) the Privacy Policy names Pagepro
  sp. z o.o. as data controller and refers to pagepro.co. Pagepro operates the
  demo site, so the legal page is Pagepro's own. The seed archive carries a
  version without those details (see `seed/README.md`).
- Links with no destination yet (Documentation, Academy, Changelog) are `#`.
  Footer social links point at the network's home page (`https://x.com`), never
  at an account: the footer picks the icon from the domain, and a `#` there hides
  the link.
- The podcast feed is fixed at 14 episodes, the latest dated 6 October 2026. The
  demo does not get new episodes, so "every other Tuesday" with no recent episode
  is expected and not a stale page.

## Evidence on hand

- Product screens: `tools/product-mocks/` (dashboard, call review, board pack,
  pipeline signals, win/loss review, content attribution, connections, pipeline
  list) and the PNGs in Sanity.
- Customer logos, integration logos, one testimonial avatar and the dune backdrop
  photos in Sanity.
- Fictional testimonials and case studies in Sanity; blog posts in Sanity.
- **Case studies by key message** (document ID, headline number). Add a row when
  a case study is published:

  | Key message                   | Case study                               | Headline number                            |
  | ----------------------------- | ---------------------------------------- | ------------------------------------------ |
  | 2. Prove which content closes | Clearpath (`caseStudyClearpath`)         | 2× attributed pipeline in 90 days          |
  | 2. Prove which content closes | Geoaura (`caseStudyGeoaura`)             | 3.1× return on content investment          |
  | 1. Know why you win and lose  | Nanodea (`caseStudyNanodea`)             | 42% increase in win rate                   |
  | 1. Know why you win and lose  | Starlight (`caseStudyStarlight`)         | 37% increase in win rate                   |
  | 1. Know why you win and lose  | Finmo (`caseStudyFinmo`)                 | 32% shorter sales cycle (47 → 32 days)     |
  | 3. See risk before the renewal | Orionbo (`caseStudyOrionbo`)            | churn warning 21 days before renewal       |
  | 4. Live in days               | none yet                                 |                                            |

- **Absent, do not fabricate as real:** press, awards, analyst reports, real
  customer names, real benchmarks, real podcast episodes or hosts. A new surface
  that needs them (e.g. a podcast) invents them inside the world above and labels
  nothing as real.

## Principles

1. **Show the deal record, not the dashboard.** Proof is a flagged account, a
   scored call, an attributed asset, with a number attached.
2. **One claim per surface.** Each page or section carries one capability and one
   proof; breadth lives on the homepage, depth on Features.
3. **Days, not months.** Every integration and setup claim stays self-serve and
   concrete; never promise engineering-free magic without naming the connector.
4. **Fiction that holds together.** Names, numbers and dates agree across pages
   and screens; a new page cites the same accounts and reps the dashboard shows.
5. **The reader is busy and senior.** Lead with the outcome, keep copy short, keep
   the CTA pair (demo, trial) the same everywhere.
