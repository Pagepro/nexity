# Nexity Marketing Skills: start here

This repository has seven skills for marketers. An AI agent (Claude) runs them for you: you
write what you need in plain words and get back a report. Three more skills do the groundwork
and come with them, ten in all: `marketing-setup` guides you through the setup,
`source-review` checks the facts in a post, and `work-humanizer` makes proposed text read like a
person wrote it (`blog-post-update` uses the last two).

| Skill | What you get |
|---|---|
| `brand-kit` | A `BRAND.md` (voice, audiences, offer, facts with sources) and a report of what the site contradicts, from a company's website |
| `blog-post-quality-review` | A critical review of a post or draft: a 0–10 score and the three fixes that matter most |
| `seo-audit` | Review a page for technical issues, search intent and concrete copy edits, crawl a site or check what changed after a fix |
| `site-contradictions` | Every place where the site says two different things about the same fact, with both quotes and a fix or a question for whoever owns the fact |
| `internal-links` | The links between your own articles that are missing, as a list for the editor |
| `blog-post-update` | Why a post lost traffic and what to change in it, as a change list for the editor |
| `sanity-draft-edits` | For sites on Sanity: a new page built from the blocks you already have, or one change across many documents, saved as drafts for you to check and publish |

The first six work on any website and any CMS. They read public pages and propose changes; nothing is
published, a person makes the change. `sanity-draft-edits` needs a site on Sanity with the Sanity
connector turned on in Claude. It saves every change as a draft, and a person publishes it in the Studio.

You don't need to know the terminal. Setup takes about 15 minutes, and the agent guides you
through it.

## 1. Install the agent

1. Download the Claude app from https://claude.com/download (Mac or Windows) and install it.
2. Sign in.
3. Make a folder for your work, e.g. `Marketing AI` in `Documents`. Reports will be saved there.
4. In the Claude app, open the **Code** tab and choose that folder.

## 2. Install the skills

In the Code tab, type these two lines, one at a time, and confirm the install when asked:

```text
/plugin marketplace add Pagepro/nexity
```

```text
/plugin install nexity-marketing-skills@nexity
```

Then start a new conversation in the same folder, so the agent sees the new skills.

## 3. Ask for setup

Type:

> Help me setup these skills for marketers

You can write in your own language. The agent will:

1. ask which skills you want and which website to test them on,
2. check what is missing on your computer and tell you, click by click, how to install it
   (usually only Node.js, a free program some skills run on),
3. install and build the rest itself; it asks before it changes anything,
4. run a short test of each skill,
5. list what you can now ask for, with example sentences.

When it asks for permission to run a command, read the one-line description and allow it. If
it asks you to restart the app, quit it completely, open it again in the same folder and write
"continue the setup".

## After setup

Open the Claude app, the **Code** tab, the same folder, and write what you need:

- "Make a brand kit for https://company.com"
- "Review this post: https://company.com/blog/…" (or paste the text)
- "Find contradictions on https://company.com"
- "Find missing internal links on https://company.com/blog/"
- "This post dropped in Google, what should we change? https://…"
- "Build a page for our webinar from the sections we already have" (Sanity sites)
- "Add a meta description to every post that has none" (Sanity sites)

Results are saved in your folder; ask the agent to open the report for you.

## Changing a site on Sanity

`sanity-draft-edits` is the one skill here that writes to a CMS. It builds a new page from the
blocks the site already has, or makes one change across many documents, and saves the result
as drafts. It shows you a plan first and writes only after you say yes. You publish in the
Studio, after looking at the preview. It asks you when your request needs facts the site does
not have, or when two pages say different things.

Set it up once, with whoever looks after the site:

1. **A developer runs `sanity schema deploy`** in the project, so the agent can read which
   blocks and fields exist. Run it again after the blocks change.
2. **Your Sanity account gets the Contributor role** (Sanity project → Members; Growth plan
   and above). A Contributor can write drafts and cannot publish or change a published
   document, so nothing reaches the live site by accident.
3. **Turn on the Sanity connector in Claude** (Settings → Connectors → Sanity) and sign in
   with that account. If you belong to several Sanity organizations, pick the one the site is
   in.
4. **Optional, for a team:** the owner of your Claude organization can set the
   `publish_documents` tool of the Sanity connector to blocked for everyone.

Then ask in plain words, and name the project and the dataset the first time. Open every new
page in the Studio preview before you publish: the agent cannot see how a page looks.

**New version of the skills?** Type `/plugin`, open **Marketplaces**, pick `nexity` and update
it (you can turn on auto-update there too). Then write "Help me setup these skills for
marketers" once more.

**Installed the plugin before it was renamed?** Until November 2026 it was called
`marketing-skills`, and that name no longer gets updates. Type `/plugin uninstall
marketing-skills@nexity`, then `/plugin marketplace update nexity` and `/plugin install
nexity-marketing-skills@nexity`, and start a new conversation.

## Other ways to install

**Codex, Cursor and other agents** (needs Node.js): ask the agent to run

```bash
npx skills add Pagepro/nexity
```

and pick all ten skills named at the top of this page from the list it shows. Then type "Help me setup these skills for marketers".

**Without installing anything into the agent:** on this repository's GitHub page, click the
green **Code** button, then **Download ZIP**. Unzip it, open the unzipped folder (the top one,
not a folder inside it) in the agent and type "Help me setup these skills for marketers".
Your reports are then saved inside that folder.
