# Clear the high and critical dependency advisories in both starters

## 📝 TLDR

`pnpm audit` reports **30 high and 1 critical** advisories in each starter (`base/`, `theme-meridian/`), all from transitive packages. Today nothing in the dependency setup lets them resolve to patched versions. Three separate things hold them back: workspace overrides with outdated minimum versions, a lockfile that was never refreshed, and one parent package with no patched release. The proposed change updates the parents within their current major (`sanity` stays on v6), raises the outdated override minimums, and adds one override that moves `domutils` to its next major. Tested in a scratch copy, this brings **both starters to 0 high / 0 critical**. Runtime behavior does not change.

## Resolved assumptions (autonomous defaults)

| # | Question | Applied default | Why | Confirm? |
|---|----------|-----------------|-----|----------|
| Q1 | `domutils@3` is reached only through `@svgr/webpack` → `@svgr/plugin-svgo` → `svgo@3` → `css-select@5`, and no release of that chain accepts `domutils@4`. Should a workspace override move it to `^4.1.0`, even though the repository rule says overrides stay within the current major (`pnpm-workspace.yaml`: "Majors are never forced"; `docs/agents/dependency-constraints.md`: "Overrides stay within the patched package's current major")? | **Answered by @jdakowicz** ([comment](https://github.com/Pagepro/nexity/pull/98#issuecomment-7991031434)): try the override and test it. If every check passes, keep it: add `"domutils@3": "^4.1.0"` and record the exception in the override comment and in `docs/agents/dependency-constraints.md` in both starters. If anything breaks, undo only this one bump and keep the rest of the change (see "Q1 check and rollback" below). | Scratch tests: `svgo@3.3.5` + `css-select@5.2.2` + `domutils@4.1.2` still inline selector-based `<style>` rules on Node 22.12.0 and 24, and svgr 8.1.0 with the starters' loader options (`icon: true`) gives byte-identical output for all 83 SVGs in both starters with `domutils` 3.2.2 and 4.1.2. The audit drops to 0 high. Reverting is one line. | confirmed (conditional on the checks) |
| Q2 | Should CI also fail on new high/critical advisories (`pnpm audit --audit-level high`)? | No, deferred. | That is a process change: CI would turn red on advisories that unrelated PRs did not cause. Observability already tracks advisories. This could be its own spec. | reversible |

## 📝 Problem Statement

Observability (npm-audit, open since 2026-12-01) flags 30 high + 1 critical advisories. Running `pnpm audit` locally on `chore/om-skills-revision` gives the same result in both starters: `base` has 15 moderate | 30 high | 1 critical, and `theme-meridian` has 2 low | 17 moderate | 30 high | 1 critical. Every flagged package is transitive. The cause for each one comes from tracing the lockfile snapshots (`base/pnpm-lock.yaml`, `snapshots:`) back to the parent that pins it, then checking that parent's declared range with `npm view`:

| Package (installed → fixed) | Pinned by | Why it stays vulnerable |
|---|---|---|
| `tar` 7.5.22 → 8.x (22 advisories, several with no fix on 7.x) | `@sanity/cli@8.34.0`, `@sanity/workbench-cli@2.19.1`, `skills@1.9.0` (all `^7.5.2x`) | These parents ask for tar 7, and the `"tar@7": "^7.5.21"` override only raises the minimum within 7.x. `@sanity/cli` ≥ 8.43 (with `skills@1.12`) depends on `tar ^8`. |
| `dompurify` 3.4.17 → 3.5.0 | `@sanity/cli-build@7.5.1` (declares `^3.4.18`), `isomorphic-dompurify@2.36.0` | The override `dompurify: "^3.4.13"` **replaces** the parents' own higher minimums. That is why the lockfile holds 3.4.17 even though `cli-build` asks for ≥ 3.4.18. |
| `ws` 8.22.0 → 8.23.0 | `@sanity/runtime-cli@17.21.6` (declares `^8.22.1`), `isomorphic-ws`, `@module-federation/dts-plugin` | Same mechanism: the override `ws: "^8.21.0"` sets a minimum below the fix. |
| `cross-spawn` 7.0.6 → 7.1.1 (includes the **critical**) | `execa@9.6.1` (`^7.0.6`) under `shadcn`, `execa@5.1.1` | The declared range already allows 7.1.x. The lockfile is stale. |
| `systeminformation` 5.33.15 → 5.33.16 | `@dotenvx/dotenvx@1.75.1` (`^5.22.11`) under `shadcn` | Range allows the fix. The lockfile is stale. |
| `parse5` 8.0.1 → 8.1.1 | `jsdom@28/29` (`^8.0.1`) | Range allows the fix. The lockfile is stale. |
| `domutils` 3.2.2 → 4.1.0 | `css-select@5.2.2` (`^3.0.1`) under `node-html-parser@7` (old `@sanity/cli-build`) **and** `svgo@3.3.5` ← `@svgr/plugin-svgo@8.1.0` ← `@svgr/webpack@8.1.0` (`web/next.config.ts`, the SVG loader) | Updating the Sanity CLI removes the `node-html-parser` path. The `svgo@3` path has no upstream fix: `@svgr/webpack@8.1.0` is the latest release and pins `svgo ^3`, and `svgo@3` pins `css-select ^5` → `domutils ^3` (see Q1). |

The brief says the problem comes "mostly through Sanity CLI packages and shadcn". That holds for the parents, but bumping them alone does not fix it. The `dompurify` and `ws` overrides keep resolving to vulnerable versions whatever the parents declare. `domutils` would also remain through `@svgr/webpack`, which the brief does not mention.

The open Dependabot PRs #94 / #95 target `main`. They bump `@sanity/cli`, `@sanity/blueprints` and `shadcn`, but they do not touch the overrides or the stale lock entries. So, by the trace above, they would leave the `dompurify`, `ws` and `domutils` advisories open.

## 📝 Proposed Solution

Apply the same change to both starters. `CONTRIBUTING.md` → "Fixes go to both starters" requires it, and both lockfiles have the same advisory set.

1. **Parents (direct deps), within their current major:**
   - root `package.json`: `@sanity/cli` `^8.32.1` → `^8.43.1`, `@sanity/blueprints` `^0.34.1` → `^0.41.2`.
   - `web/package.json`: `shadcn` `^4.23.0` → `^4.24.1`.
   - Refresh `sanity` to the latest 6.x (6.28.2; the declared `^6.24.0` range stays). That brings `isomorphic-dompurify@4.10` and `@sanity/cli ^8.39`. **No move to `sanity@7`**: that is a major and out of scope.
2. **Overrides in `pnpm-workspace.yaml`:**
   - Keep `"tar@7": "^7.5.21"` as it is. The override only rewrites tar 7 requests, so it never holds back the parents' `tar ^8`. Once the parents are updated, nothing resolves to tar 7. `AGENTS.md` ("Don't remove them") asks to keep overrides. Verified: with it kept, both starters still reach 0 high / 0 critical.
   - `ws: "^8.21.0"` → `"^8.23.0"`, `dompurify: "^3.4.13"` → `"^3.5.0"`. The overrides stay because they still protect against stale parents. Only their minimums move past the fix.
   - Add `"domutils@3": "^4.1.0"` (Q1), and add the exception to the existing comment ("Majors are never forced … except `domutils@3` → 4: `svgo@3` has no release on `css-select` ≥ 6; verified against svgr's SVG loader").
   - Add the same exception to `docs/agents/dependency-constraints.md` in both starters, next to the `uuid`/`esbuild` note. Root `AGENTS.md` requires a rule change in `docs/agents/` to go into both starters. Otherwise the agent docs would contradict the workspace.
   - Both bullets above stay only if the Q1 check below passes.

**Q1 check and rollback (per @jdakowicz's answer).** The `domutils` override is kept only if all of these pass in both starters with it in place:

- the starter's validation gate: `pnpm install --frozen-lockfile && pnpm lint && pnpm format:check && pnpm typecheck`;
- `pnpm build` of `web` (or, without Sanity env, `next dev` rendering a page that imports an SVG component) with no SVG loader error;
- the SVG loader output is unchanged: the compiled output of each SVG module (or a svgr `transform` run with `icon: true` over every committed `*.svg`) is identical to the base branch;
- `pnpm peers check` reports no issues.

If any of them fails and the failure goes away when the override is removed, it counts as broken. Then remove only the `"domutils@3"` override line, its comment exception and the `dependency-constraints.md` exception, refresh the lock, and keep everything else. The two `domutils` high advisories then stay open. The PR names them, with the failing check and its output, as the only remaining high findings. No `auditConfig` ignore is added: the answer asks to undo the bump, not to hide the advisories.
3. **Lockfile:** `pnpm update -r --lockfile-only` for the packages above plus `cross-spawn`, `systeminformation`, `parse5`, then `pnpm install`. The lock picks up `cross-spawn@7.1.2`, `systeminformation@5.33.39`, `parse5@8.1.1`, `ws@8.23.4`, `dompurify@3.5.2`, `tar@8.1.12`.
4. **Peer dependency:** the update makes `@sanity/mutate@0.18.4` want `xstate ^5.33.4` (installed 5.33.3; `pnpm peers check` was clean before). Bump `xstate` within 5.x in the same lock refresh so `pnpm peers check` stays clean.

**Alternatives considered**

- *Merge Dependabot #94/#95 and stop there.* They target `main`, not this base, and they leave the overrides in place, so most of the advisories would remain.
- *`sanity@7`.* It would also resolve the chain, but it is a major Studio upgrade. Staying on v6 (6.28.2, `maintenance-v6`) already pulls in every fixed transitive version.
- *Override `svgo@3` → 4, or replace `@svgr/webpack` with a custom loader built on `@svgr/core` + `@svgr/plugin-jsx` (no svgo).* Each is a larger change than a one-line `domutils` override. A person can choose one through Q1 if they prefer.
- *Ignore the domutils advisories (`pnpm.auditConfig.ignoreGhsas`).* svgo only processes SVG files committed to the repo, at build time, so the real exposure is low. But the finding would still show on the dashboard. Kept as the answer to Q1 if the override is rejected.

## 📝 Architecture

This changes the dependency manifests only: per starter, root `package.json`, `web/package.json`, `pnpm-workspace.yaml` and `pnpm-lock.yaml`. If Q1 is accepted, it also changes `docs/agents/dependency-constraints.md`. `studio/package.json` keeps `sanity ^6.24.0`, and only the lock moves. No application code, schema or content changes. Affected tooling: the Sanity CLI (`sanity dev/build/deploy`, `sanity blueprints *` scripts), the `shadcn` CLI (component generation), and the SVG → React loader in `web/next.config.ts` (Turbopack rule using `@svgr/webpack`, `icon: true`).

## 📝 Edge Cases & Failure Scenarios

- **SVG imports break under `domutils@4`.** `svgo` runs `css-select` while it optimizes, so a break would show as a build error or SVG icons rendering differently. Check and rollback: "Q1 check and rollback" in the Proposed Solution. None of the 83 committed SVGs carries a `<style>` element today, so the byte-identical output does not exercise `css-select`'s selector path; the separate `<style>` inlining test covers it.
- **`domutils@4` is ESM-only, and `css-select@5` loads it with `require()`.** That works only on Node ≥ 22.12 (`require(esm)`), which is exactly the starters' floor (`engines.node >=22.12.0`, `.nvmrc` 22.12.0). Verified: svgo inlines `<style>` rules with `domutils@4.1.2` on Node 22.12.0 and 24. Lowering the Node floor below 22.12 would break the SVG loader, so this override has to be revisited before that happens.
- **Sanity CLI 8.34 → 8.43 behavior drift** (blueprints, deploy). Check: `pnpm blueprints:plan`, `pnpm --filter @nexity/studio build`. Commands that need Sanity credentials may not run in CI; the PR has to say which ones were run.
- **New advisories land between the spec and implementation.** Re-run `pnpm audit --audit-level high` as the last step and treat anything new in the same packages as in scope.

## 📝 Risks & Impact Review

Risk is low to medium: devDependency/CLI tooling and one build-time loader change. Nothing ships to visitors except the output of the SVG loader. Rollback is a revert of the manifest + lockfile commit. The one departure from repository policy is Q1 (forcing a major through an override). A person confirmed it on the condition that the checks pass, and the exception is written into the override comment and `dependency-constraints.md`, not hidden in the change.

## 📋 Implementation Plan

### Phase 1: Clear the advisories in both starters (one PR)

1. **`base/`**: apply Proposed Solution items 1–4, including the `domutils` override and the `docs/agents/dependency-constraints.md` exception. Verify `pnpm audit --audit-level high` exits 0, and `pnpm peers check` reports no issues.
2. **`base/` gate and Q1 check**: run every check in "Q1 check and rollback". If one fails because of the override, apply the rollback there and re-run the gate.
3. **`theme-meridian/`**: repeat steps 1–2 with the same version changes. The Q1 outcome must be the same in both starters: if the override breaks either one, roll it back in both.
4. **Final audit**: `pnpm audit --audit-level high` in both folders, and paste the summary lines into the PR together with the Q1 check results. Done when both starters show 0 high / 0 critical (or, after a Q1 rollback, only the two `domutils` advisories, named in the PR) and the Observability finding clears after the next Sync.
