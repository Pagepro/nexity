# AGENTS.md (repository)

This repository holds two independent starters, `base/` and `theme-meridian/`, plus the
agent layer in `.agents/`. Each starter has its own `AGENTS.md`, `DESIGN.md` and
`BRAND.md`; work inside one starter by its own files.

- **A fix goes into both starters** in the same change (schemas, GROQ, preview, SEO, a
  section bug, a rule in `AGENTS.md` or `docs/agents/`). Only the look and content of one
  starter stay in one folder, plus the extras `theme-meridian/` has and `base/` leaves out
  (podcast, integrations, impact calculator, benchmarks, "Copy as Markdown" button). See `CONTRIBUTING.md` → "Fixes go to both starters".
- **Neither starter mentions the other.** A project is made from one of them and never sees
  the other folder.
- **No comments that restate the code**, in the starters and in `.agents/` scripts alike: only
  workarounds, must-know constraints and "change it here" hints (each starter's `AGENTS.md` →
  "Code design").
- **Skills and reviewers live in `.agents/`**; `.claude/` holds only symlinks to it.
  `base/.agents/` and `theme-meridian/.agents/` are generated snapshots: edit the root
  source, then run `node .agents/export.mjs` and commit both snapshots.
- **HTML reports follow Brand Kit.** Use the shared layout in `.agents/reports/`.
- **Bump the marketing plugin once per release.** When a PR changes marketing skills, set
  `version` in `plugins/nexity-marketing-skills/.claude-plugin/plugin.json` one increment
  above the version on the PR's base branch. Use the highest bump required by the whole PR
  (patch for fixes, minor for new skills or features, major for removals or renames).
  Keep that version through follow-up commits and review fixes. If the required bump or
  base version changes, recalculate from the base branch. CI runs
  `node .agents/check-plugin-version.mjs`. See `CONTRIBUTING.md`.
- **A marketer asking to set up the marketing skills** ("Help me setup these skills for
  marketers") gets `.agents/skills/marketing-setup/SKILL.md`, even when the agent does not list
  it (a ZIP can break the `.claude/skills` link). See `MARKETING-SKILLS-README.md`.
- **Keep each starter's root + `web/` `AGENTS.md` under ~30 KB together**: Codex reads 32 KiB
  per directory chain, this file included.
