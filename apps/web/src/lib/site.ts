// Build-time data for every page. The site reads the curriculum only through
// @domsem/curriculum, the same path editions and the agent use.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { CurriculumIndex, loadValidCurriculum, renderMarkdown, type Rendered, type Unit } from "@domsem/curriculum";
import { unitPath } from "@domsem/books";

export const SITE = {
  name: "Formed Parents",
  project: "Domestic Seminary",
  tagline: "Preparing parents. Forming generations.",
  description: "A lifelong Catholic formation resource, beginning before parenthood.",
  origin: "https://formedparents.org",
  repo: "https://github.com/cyharyanto/domsem",
  locale: "en",
} as const;

/** Repository root: the nearest ancestor of the working directory holding the workspace file. */
export const ROOT = (() => {
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) return dir;
    if (dirname(dir) === dir) throw new Error("repository root not found");
  }
})();

export const curriculum = loadValidCurriculum(ROOT);
export const index = new CurriculumIndex(curriculum, SITE.locale);

export const unitHref = (id: string): string | undefined => {
  const u = index.unit(id);
  return u ? unitPath(u.meta.slug) : undefined;
};

const rendered = new Map<string, Rendered>();
export function render(file: string, body: string): Rendered {
  let r = rendered.get(file);
  if (!r) {
    r = renderMarkdown(body, { unitHref });
    rendered.set(file, r);
  }
  return r;
}

function git(...args: string[]): string | undefined {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** The source revision this build was made from. */
export const REVISION = {
  /** Release version (set by release-please in package.json). */
  version: (JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8")) as { version: string }).version,
  // The checked-out commit, not GITHUB_SHA: a redeploy of an earlier tag runs
  // in a workflow whose GITHUB_SHA is the head of main.
  commit: git("rev-parse", "HEAD") ?? process.env.GITHUB_SHA ?? "unknown",
  dirty: Boolean(git("status", "--porcelain")),
  builtAt: new Date().toISOString(),
};

/** Date of the last commit that touched a file (YYYY-MM-DD). Needs full history. */
export function lastChanged(file: string): string | undefined {
  return git("log", "-1", "--format=%cs", "--", file);
}

export const links = {
  source: (file: string) => `${SITE.repo}/blob/main/${file}`,
  history: (file: string) => `${SITE.repo}/commits/main/${file}`,
  edit: (file: string) => `${SITE.repo}/edit/main/${file}`,
  // Opens the "Report a problem with a unit" issue form, with the unit filled in.
  report: (u: Unit) =>
    `${SITE.repo}/issues/new?${new URLSearchParams({
      template: "unit-problem.yml",
      title: `[${u.meta.id}] ${u.meta.title}: `,
      unit: `${u.meta.title}: ${SITE.origin}/u/${u.meta.id}/`,
    })}`,
};

export const stagePath = (id: string) => `/stages/${id}/`;
export const domainPath = (id: string) => `/domains/${id}/`;
export { unitPath };

export const REVIEW_LABEL: Record<string, string> = {
  "unreviewed-draft": "Unreviewed draft",
  "in-review": "In review",
  "editorially-reviewed": "Editorially reviewed",
};

export const AUDIENCE_LABEL: Record<string, string> = {
  parent: "Parents",
  child: "Children",
  adolescent: "Adolescents",
  "young-adult": "Young adults",
  grandparent: "Grandparents",
};
