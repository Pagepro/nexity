# Execution plan: clear high and critical dependency advisories in both starters

Source doc: .ai/specs/2026-12-23-dependency-advisories-high-critical.md
Refs: #98 (approved spec PR)

## Goal

`pnpm audit --audit-level high` exits 0 in `base/` and `theme-meridian/` (0 high / 0 critical), with no runtime behavior change and `sanity` kept on v6.

## Scope

Per starter: root `package.json`, `web/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, and (Q1 kept) `docs/agents/dependency-constraints.md`.

## Non-goals

- `sanity@7` or any other major upgrade of a direct dependency.
- CI audit gate (spec Q2, deferred).
- Application code, schema or content changes.

## Implementation Plan

### Phase 1: base/

1.1 Bump parents (`@sanity/cli ^8.43.1`, `@sanity/blueprints ^0.41.2`, `shadcn ^4.24.1`), refresh `sanity` 6.x, raise `ws`/`dompurify` override minimums, add `"domutils@3": "^4.1.0"` with the documented exception, refresh lock (`cross-spawn`, `systeminformation`, `parse5`, `xstate`).
1.2 Gate + Q1 check: validation gate, `pnpm peers check`, `pnpm audit --audit-level high`, web build / SVG loader output identical to base branch.

### Phase 2: theme-meridian/

2.1 Same version changes as 1.1.
2.2 Same checks as 1.2 (Q1 outcome must match in both starters).

### Phase 3: Final audit

3.1 `pnpm audit --audit-level high` summary in both starters recorded in the PR.

## Risks

- pnpm 12's default 24 h `minimumReleaseAge` rejects `@sanity/cli@8.43.1` and three CLI packages (published 2026-12-22 21:1x UTC). Decided: exact-version `minimumReleaseAgeExclude` entries in both workspaces (the spec requires `^8.43.1`); a frozen install verifies the lock against the policy, so the lock cannot pass without them until the versions age.
- `pnpm blueprints:plan` needs a Sanity login; not run here.

- `domutils@4` is ESM-only; relies on Node >= 22.12 `require(esm)` (the starters' floor). Rollback: drop the one override line in both starters.
- Sanity CLI 8.34 → 8.43 drift; commands needing Sanity credentials cannot run here.

## Progress

PR: #99

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: base/

- [x] 1.1 Update base parents, overrides and lockfile — 7dcd0f1
- [x] 1.2 Run base gate and Q1 check — 7dcd0f1

### Phase 2: theme-meridian/

- [x] 2.1 Update theme-meridian parents, overrides and lockfile — 3011879
- [x] 2.2 Run theme-meridian gate and Q1 check — 3011879

### Phase 3: Final audit

- [x] 3.1 Record final audit in both starters — 3011879

### Phase 4: Review feedback — remaining Dependabot advisories

- [x] 4.1 Clear the moderate/low advisories in both starters (`minimatch@10` → 11, `css-what@6` → 8, `fast-uri`, `semver` 5/6, `postcss-selector-parser` 7); `pnpm audit` reports none, SVG loader output identical — 7fb017a
