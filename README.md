# Nexity

[![GitHub stars](https://img.shields.io/github/stars/Pagepro/nexity?style=social)](https://github.com/Pagepro/nexity)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FPagepro%2Fnexity&root-directory=theme-meridian%2Fweb&project-name=nexity-meridian&repository-name=nexity-meridian&env=NEXT_PUBLIC_SANITY_PROJECT_ID%2CNEXT_PUBLIC_SANITY_DATASET%2CSANITY_API_READ_TOKEN%2CSANITY_REVALIDATE_SECRET&envDescription=Enter%20your%20Sanity%20project%20ID%20and%20dataset%2C%20a%20Viewer%20token%20for%20private%20reads%20and%20visual%20editing%2C%20and%20a%20secret%20for%20revalidation.&envLink=https%3A%2F%2Fgithub.com%2FPagepro%2Fnexity%2Ftree%2Fmain%2Ftheme-meridian%23deploy-to-vercel)

Deploy the Meridian demo site on Next.js and Sanity. You need a free Sanity project.

Nexity is an open source system for starting and growing AI-native websites on Next.js + Sanity.

It is for teams where every website change lands on a developer. Nexity gives coding agents (Claude Code, Codex, Cursor) the design system, the blocks and the Sanity schema, so marketing can build new sections with AI and a developer reviews the result before it goes live.

![A request to add a section goes to the create-section skill, which reads AGENTS.md, DESIGN.md and BRAND.md and builds the section; styling-fidelity-reviewer then checks it against DESIGN.md](assets/agent-layer.png)

Live demo: https://meridian.nexity.build

## Quick start

Requirements: Node.js 22.12 or newer, pnpm 12.15 (`corepack enable` picks it up), a Sanity account (the free plan works).

```bash
npm create sanity@latest -- --template Pagepro/nexity/base
cd <your project folder>
pnpm dev
```

The site runs on http://localhost:3000 and the Studio on http://localhost:3000/admin.

The project comes with the agent layer: skills and reviewers in `.agents/`, already linked for Claude Code and Codex. Check the setup with `pnpm agent:doctor`. To link Cursor, take a newer version of the skills or set them up by hand, see [Agent layer](#agent-layer).

## What makes Nexity different

Nexity gives a coding agent more than build instructions. It gives it the rules of your brand and reviewers that check its work.

- **`DESIGN.md`: how it looks.** Tokens, section anatomy, do's and don'ts, read by every skill that touches what a visitor sees.
- **`BRAND.md`: what it says.** Audience, voice, messaging.
- **`AGENTS.md`: how to build.** Architecture, commands, conventions and step-by-step checklists.
- **Read-only reviewers** in `.agents/agents/`: `styling-fidelity-reviewer` checks a section against `DESIGN.md`, `sanity-schema-reviewer` and `groq-parity-reviewer` check the schema and the queries. The `create-section` skill runs them.
- **Skills** for setting up a project, creating sections, fixing links, writing alt texts and auditing Sanity use.
- **Marketing skills** for any site and any CMS, read-only by default.

Details and install options: see [Agent layer](#agent-layer).

## What is in the repository

Nexity Base ([`base/`](base/)) is a pnpm monorepo with two packages:

- **`web/`**: the Next.js 16 app (App Router, Tailwind CSS 4, TypeScript), with the Sanity Studio embedded at `/admin`.
- **`studio/`**: a standalone Sanity Studio with the same schemas. Schemas live here and `web/` imports them.

This repository holds the starter, a demo site built on it (`theme-meridian/`) and, in `.agents/`, the agent layer that works with them: skills and read-only agents (reviewers, auditors) for any coding agent (Claude Code, Codex, Cursor and others).

## Stack

| | Version |
|---|---|
| Next.js | 16.5 (App Router, Turbopack) |
| React | 19.3 |
| Sanity Studio | 6.28 (`next-sanity` 13.5, `@sanity/client` 8.18) |
| Tailwind CSS | 4.3, with shadcn/ui |
| TypeScript | 7.1 |
| Zod | 4.6 |
| Oxlint / Oxfmt | 1.98 / 0.83 |
| c15t (cookie consent) | 3.3 (`@c15t/nextjs`) |
| Resend | 6.48 |
| Node.js | 22.12 or newer |
| pnpm | 12.15 |

Versions are the minimums in each starter's `package.json`; both starters use the same ones.

## Start here

| Entry | What you get | How to start |
|---|---|---|
| [`base/`](base/) | Unbranded foundation: the parts most projects use, in a neutral look (default Tailwind palette, Inter). Starts on an empty dataset and shows a **Next steps** screen until you add the first content. | `npm create sanity@latest -- --template Pagepro/nexity/base` |
| [`theme-meridian/`](theme-meridian/) | Demo site for Meridian, a fictional B2B brand: everything in base plus a podcast, an integrations library, an impact calculator, sales benchmarks and a "Copy as Markdown" button, with full design, product mocks and seed content. | `npm create sanity@latest -- --template Pagepro/nexity/theme-meridian`, then `pnpm seed` |
| [`.agents/`](.agents/) | The agent layer: skills and read-only agents for setting up a project, creating sections, fixing links, writing alt texts and auditing Sanity use. | Already in every project made from a starter; `pnpm agent:doctor` checks it (see [Agent layer](#agent-layer)) |
| Marketing skills | Audits and content skills for any site and any CMS, read-only by default. | `/plugin marketplace add Pagepro/nexity`, then `/plugin install nexity-marketing-skills@nexity`. Start from [`MARKETING-SKILLS-README.md`](MARKETING-SKILLS-README.md) |

`sanity init` creates or picks a Sanity project and dataset, downloads the starter folder (the agent layer included), writes `web/.env.local` and `studio/.env` with the project id and dataset, creates the API tokens, adds the localhost CORS origins and installs the dependencies.

Locally, the standalone Studio at http://localhost:3333 (also started by `pnpm dev`) reloads faster than `/admin`. Production serves only the Studio embedded at `/admin`.

In `theme-meridian/`, run `pnpm seed` to import the Meridian dataset (pages, posts, case studies, images) into the dataset you picked. The seed replaces documents with the same IDs, so use a fresh dataset.

Each starter has its own `README.md` and `docs/` with setup details, environment variables and deployment notes.

## Screenshots

| `base` | `theme-meridian` |
|---|---|
| ![base starter homepage](assets/base-home.png) | ![Meridian demo homepage](assets/meridian-home.png) |
| ![base starter pricing page](assets/base-pricing.png) | ![Meridian demo pricing page](assets/meridian-pricing.png) |
| ![base starter blog listing](assets/base-blog.png) | ![Meridian demo blog listing](assets/meridian-blog.png) |

## Features

Both starters share the features below. Meridian adds its own look, seed content and a few extras (marked *Meridian only*). The full list for editors and marketers is in each starter's `docs/FEATURES.md`.

- **Page builder**: about two dozen ready-made blocks (hero, feature grids, bento grid, split sections, stats, pricing, comparison table, testimonials, FAQ, contact form, CTA, listings and more). Each block has shared options: visibility, light/dark theme, dividers and an anchor ID.
- **Content types**: pages, blog, case studies, reusable libraries (authors, testimonials), shared sections, global sections injected across URL areas, header, footer and site settings. *Meridian only*: podcast episodes and an integrations library.
- **Editing**: Studio at `/admin` on the same domain, click-to-edit visual preview, live draft preview, tag-based revalidation on publish (no rebuilds), and a Sections Gallery with sample content for every block.
- **Redirects and rewrites** managed in the CMS, live about two minutes after publishing, with patterns, query-string passthrough and loop protection.
- **SEO**: per-page title, description, share image, noindex/nofollow, canonical and hreflang; generated share images; XML sitemap; `robots.txt` with a single `IS_INDEXABLE` launch switch; schema.org JSON-LD; pre-launch GROQ checks for missing or out-of-range titles and descriptions (`docs/guides/before-release.md`).
- **Content for AI agents**: `llms.txt`, and every page as Markdown (add `.md` to any URL). *Meridian only*: a "Copy as Markdown" button on posts, case studies and episodes.
- **Site basics**: GDPR cookie consent (c15t), Google Tag Manager by env var, a contact form sent through Resend, image optimization through the Sanity CDN, a PWA manifest.
- **Infrastructure as code**: `sanity.blueprint.ts` sets up CORS origins and the revalidation function from env vars.
- **Tooling**: TypeScript, Sanity TypeGen, Zod-validated env vars, Oxlint and Oxfmt.
- **Agent layer**: `AGENTS.md` (how to build), `DESIGN.md` (how it looks) and `BRAND.md` (what it says) give any coding agent the project's rules, plus skills and read-only agents in `.agents/`. See [Agent layer](#agent-layer).

## Agent layer

Every coding agent working on a Nexity project reads the same files. Nothing in them is tied to one vendor.

| File | Role | Read by |
|---|---|---|
| `AGENTS.md` (root, `web/`, `studio/`) | How to build: architecture, commands, conventions, the step-by-step checklists | Codex, Cursor, fx and most agents natively; Claude Code through `CLAUDE.md`, a one-line `@AGENTS.md` import |
| `DESIGN.md` | How it looks: tokens in the frontmatter, then section anatomy and do's and don'ts | Every skill that touches what a visitor sees, and `styling-fidelity-reviewer` |
| `BRAND.md` | What it says (a filled-in example in Meridian, a template in `base`): audience, voice, messaging, the invented world of names and numbers | `create-section`, `project-setup`, `generate-alts`, `product-mock` |
| `.agents/skills/<name>/SKILL.md` | Repeatable workflows (set up a project, create a section, fix links, write alts, audit Sanity use) in the open Agent Skills format | Codex from `.agents/skills/`; Claude Code from `.claude/skills/`, a symlink to it |
| `.agents/agents/<name>.md` | Read-only reviewers and auditors with a fixed checklist and output format | Claude Code as subagents (`.claude/agents/` symlink); any other agent reads the file and walks the checklist |
| `.fx.json` | Shared fx limits and instruction loading | fx when it runs from the repository root |

Each starter has its agent layer inside, and `sanity init --template` downloads it with the rest of the folder: `.agents/skills/`, `.agents/agents/`, the installer in `.agents/tooling/` and the `.claude/` symlinks. A new project has the skills and agents from the start; there is nothing to copy. This repository has the same symlinks, so Claude Code, Codex and fx pick up the skills when you open it.

From the project root:

```bash
pnpm agent:doctor                                  # check Node, pnpm, env files, agent files and client links
pnpm agent:install                                 # repair missing .claude/ links
pnpm agent:install --clients claude,codex,cursor   # also link .cursor/skills
```

### Use fx

[fx](https://fx.sh) is an optional coding-agent harness. Install it, open the
repository root and run `fx`. It reads the root and nested `AGENTS.md` files,
uses the shared limits in `.fx.json`, and discovers the skills in `.agents/`.

To take a newer version of the skills, or a skill added later, clone this repository at the version you want and pass it as the source. The installer only reads files from that checkout: it downloads nothing and runs no code from it.

```bash
git clone https://github.com/Pagepro/nexity ../nexity
pnpm agent:update --source ../nexity --dry-run                   # show what would change
pnpm agent:update --source ../nexity                             # update the installed skills and agents
pnpm agent:install --source ../nexity --skills <name>,<name>     # add skills, with the agents they need
```

`.agents/install-lock.json` records what was installed, and an update stops instead of overwriting a file you changed.

### Manual setup (alternative)

The skills and agents are plain files, not a plugin, so you can also copy them by hand. Use this in a project that has no `.agents/` (one not made from a starter), or when you want a single skill without the installer. Keep `.agents/` as the one copy and point Claude Code at it with two relative symlinks:

```bash
# without a clone: fetch one skill, or all agents
npx degit Pagepro/nexity/.agents/skills/create-section .agents/skills/create-section
npx degit Pagepro/nexity/.agents/agents .agents/agents

# from your project root, with this repository cloned next to it
mkdir -p .agents/skills .agents/agents

# copy a skill
cp -R ../nexity/.agents/skills/create-section .agents/skills/

# or symlink it, so it follows updates to the clone
ln -s "$(realpath ../nexity/.agents/skills/create-section)" .agents/skills/create-section

# agents used by the skills
cp ../nexity/.agents/agents/*.md .agents/agents/

# Claude Code reads .claude/; point it at the same files
mkdir -p .claude && ln -s ../.agents/skills .claude/skills && ln -s ../.agents/agents .claude/agents
```

A project made from a starter already has these folders and links, so skip this there: `degit` refuses a folder that is not empty, and `ln -s` puts a stray link inside the existing one. Pick one way per project: a file copied by hand is unknown to `.agents/install-lock.json` and can block the next `pnpm agent:update`.

What the agent layer holds:

- Building a site: `project-setup`, `create-section`, `sanity-module-catalog`, `pr-writeup`, `work-humanizer`, `product-mock`. `product-mock` works only in `theme-meridian`. `pr-writeup` needs `work-humanizer` next to it.
- Maintaining a site: `link-fix`, `generate-alts`, `sanity-optimizations`, `seo-audit`.
- [SEO audit](.agents/skills/seo-audit/SKILL.md) also ships in the marketing plugin. Ask for a page review with technical checks, search intent and suggested copy, a site crawl or verification after a deployment. Published Sanity and Search Console data are optional.
- For marketers, in this repository only (any site and any CMS, read-only by default, not in the starters): `brand-kit`, `site-contradictions`, `blog-post-quality-review`, `internal-links`, `blog-post-update` (needs `blog-post-quality-review`, `source-review` and `work-humanizer` next to it). One more is for Sanity sites only: `sanity-draft-edits` builds a page from existing blocks or changes many documents at once through the Sanity MCP server, and saves everything as drafts. They install as the Claude Code plugin `nexity-marketing-skills` (`/plugin marketplace add Pagepro/nexity`, then `/plugin install nexity-marketing-skills@nexity`) or with `npx skills add Pagepro/nexity`; `marketing-setup` then walks a marketer through the rest. Start from [`MARKETING-SKILLS-README.md`](MARKETING-SKILLS-README.md).
- Agents in `.agents/agents/`: the reviewers `content-model-architect`, `styling-fidelity-reviewer`, `sanity-schema-reviewer` and `groq-parity-reviewer` (run by `create-section`) and `link-reviewer` (run by `link-fix` and `create-section`); the auditors `sanity-query-auditor`, `sanity-image-auditor` and `sanity-delivery-auditor` (run by `sanity-optimizations`); and `alt-text-writer` (run by `generate-alts`).
- `work-humanizer` comes from [phuryn/work-humanizer](https://github.com/phuryn/work-humanizer) (MIT, license file kept in the skill folder).

[`.agents/README.md`](.agents/README.md) describes each skill and agent; `docs/guides/skills.md` in either starter covers installing them.

## Known limitations

- A project made from a starter is your own copy and does not update itself. By the time Nexity changes, you have made plenty of changes of your own (new sections, styles, content model), so a merge from this repository would conflict. To update, take the list of commits made here since you created the project and ask your coding agent to apply the ones you want to your code. The agent layer has its own command: `pnpm agent:update --source <checkout>` updates the skills and agents.
- Single-language site: the starters have no multi-language support.
- The newsletter signup is UI only: the form works, but the addresses are not stored or sent anywhere until you connect an email provider (Resend, Mailchimp, ConvertKit or another).
- Redirects and rewrites from the CMS go live about two minutes after publishing, not at once.
- Some skills need tools the installer does not install: a browser the agent can drive (Chrome) for `sanity-module-catalog` and for the screenshots in `pr-writeup`, Python with Pillow or ImageMagick for `pr-writeup`, and a Sanity token with write access for `link-fix` and `generate-alts`. Each `SKILL.md` lists what it needs.
- `product-mock` works only in `theme-meridian/`.
- The Meridian seed replaces documents with the same IDs, so use a fresh dataset.
- In production the Studio is served only at `/admin`; the standalone Studio on port 3333 is for local work.

## Docs and support

- Docs: [`base/docs/README.md`](base/docs/README.md) and [`theme-meridian/docs/README.md`](theme-meridian/docs/README.md)
- Bugs and questions: https://github.com/Pagepro/nexity/issues

If Nexity saves you time, [star it on GitHub](https://github.com/Pagepro/nexity). It helps other teams find it.

## Contributing

Pull requests and issues are welcome. Start with:

- [CONTRIBUTING.md](CONTRIBUTING.md): how the repository is laid out, how to run a starter, the checks to run and what a pull request needs.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md): how we treat each other here, and where to report a problem.
- [SECURITY.md](SECURITY.md): how to report a vulnerability in private. Don't open a public issue for it.

## License

[MIT](LICENSE) © 2026 Pagepro
