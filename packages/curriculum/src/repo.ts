// Facts about the repository a build runs in: its root, the checked-out
// revision and when files last changed. Node only.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** The nearest ancestor of `start` that holds the workspace file. */
export function findRepoRoot(start: string = process.cwd()): string {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(join(dir, "pnpm-workspace.yaml"))) return dir;
    if (dirname(dir) === dir) throw new Error(`no repository root above ${start}`);
  }
}

export function git(root: string, ...args: string[]): string | undefined {
  try {
    return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** The checked-out commit. Prefer it to CI variables, which name the triggering commit. */
export function revision(root: string): { commit: string; dirty: boolean } {
  return {
    commit: git(root, "rev-parse", "HEAD") ?? process.env.GITHUB_SHA ?? "unknown",
    dirty: Boolean(git(root, "status", "--porcelain")),
  };
}

const changed = new Map<string, string | undefined>();

/** Committer date (ISO 8601) of the last commit that touched a file. Needs full history. */
export function lastChanged(root: string, file: string): string | undefined {
  const key = `${root}\0${file}`;
  if (!changed.has(key)) changed.set(key, git(root, "log", "-1", "--format=%cI", "--", file));
  return changed.get(key);
}

/** The release version, kept in the root package.json by the release tooling. */
export function releaseVersion(root: string): string {
  return (JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string }).version;
}
