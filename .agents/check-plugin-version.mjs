#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const baseRef = process.argv[2] ?? "origin/main";
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

const versionAt = (ref, manifest) => {
  try {
    return JSON.parse(git("show", `${ref}:${manifest}`)).version ?? null;
  } catch {
    return null;
  }
};

// MAJOR.MINOR.PATCH only: a pre-release tag would need rules nobody here uses.
const parse = (version) => {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version ?? "");
  return match ? match.slice(1).map(Number) : null;
};

const isHigher = (after, before) => {
  for (let index = 0; index < 3; index += 1) {
    if (after[index] !== before[index]) return after[index] > before[index];
  }
  return false;
};

const mergeBase = git("merge-base", baseRef, "HEAD");
const failures = [];
for (const name of readdirSync(join(root, "plugins"))) {
  const manifest = `plugins/${name}/.claude-plugin/plugin.json`;
  if (!existsSync(join(root, manifest))) continue;
  const changed = git("diff", "--name-only", mergeBase, "HEAD", "--", `plugins/${name}`);
  if (!changed) continue;
  const before = versionAt(mergeBase, manifest);
  const after = JSON.parse(readFileSync(join(root, manifest), "utf8")).version;
  const afterParts = parse(after);
  if (!afterParts) {
    failures.push(`${name}: "version" in ${manifest} is "${after}", expected MAJOR.MINOR.PATCH.`);
    continue;
  }
  const beforeParts = parse(before);
  if (!beforeParts || isHigher(afterParts, beforeParts)) {
    console.log(`${name}: ${before ?? "new"} -> ${after}`);
    continue;
  }
  failures.push(
    `${name}: files changed but "version" in ${manifest} went from ${before} to ${after}.\n` +
      "  It has to go up.\n" +
      "  Bump it: patch for a fix, minor for a new skill or feature, major when a skill is\n" +
      "  removed or renamed. Claude offers an update only when this number goes up.",
  );
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("plugin versions: ok");
