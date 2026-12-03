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

const mergeBase = git("merge-base", baseRef, "HEAD");
const failures = [];
for (const name of readdirSync(join(root, "plugins"))) {
  const manifest = `plugins/${name}/.claude-plugin/plugin.json`;
  if (!existsSync(join(root, manifest))) continue;
  const changed = git("diff", "--name-only", mergeBase, "HEAD", "--", `plugins/${name}`);
  if (!changed) continue;
  const before = versionAt(mergeBase, manifest);
  const after = JSON.parse(readFileSync(join(root, manifest), "utf8")).version;
  if (before === null || before !== after) {
    console.log(`${name}: ${before ?? "new"} -> ${after}`);
    continue;
  }
  failures.push(
    `${name}: files changed but "version" in ${manifest} is still ${after}.\n` +
      "  Bump it: patch for a fix, minor for a new skill or feature, major when a skill is\n" +
      "  removed or renamed. Claude offers an update only when this number changes.",
  );
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("plugin versions: ok");
