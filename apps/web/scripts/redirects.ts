// Redirect rules, derived from the curriculum so permalinks and old URLs
// follow units wherever they move.
import { resolve } from "node:path";
import { CurriculumIndex, loadValidCurriculum } from "@domsem/curriculum";
import { unitPath } from "@domsem/books";

export interface Rule {
  from: string;
  to: string;
  status: 301 | 302;
  /** True for URLs of the v0.1 Jekyll site. */
  legacy: boolean;
}

const root = resolve(import.meta.dirname, "../../..");
const curriculum = loadValidCurriculum(root);
const index = new CurriculumIndex(curriculum, "en");

export function redirectRules(): Rule[] {
  const rules: Rule[] = [];
  const add = (from: string, to: string, status: 301 | 302, legacy = true) => {
    rules.push({ from, to, status, legacy });
    if (from.endsWith("/") && from.length > 1) rules.push({ from: from.slice(0, -1), to, status, legacy });
  };

  // Permanent links by unit id. 302, so browsers do not cache a slug that may change.
  for (const u of index.units) add(`/u/${u.meta.id}/`, unitPath(u.meta.slug), 302, false);
  // A renamed unit keeps its old reading URLs.
  for (const u of index.units) for (const old of u.meta.previous_slugs) add(unitPath(old), unitPath(u.meta.slug), 301, false);

  // URLs of the v0.1 Jekyll site.
  for (const u of index.units) for (const p of u.meta.legacy?.paths ?? []) add(p, unitPath(u.meta.slug), 301);
  for (const p of curriculum.pages) for (const old of p.meta.legacy?.paths ?? []) add(old, `/${p.meta.slug}/`, 301);
  const parts: Record<string, string> = {
    "/part-i-preschool/": "/stages/infancy/",
    "/part-ii-primary/": "/stages/early-primary/",
    "/part-iii-secondary/": "/stages/early-adolescence/",
    "/part-iv-adulthood/": "/stages/adult-children/",
  };
  for (const [from, to] of Object.entries(parts)) add(from, to, 301);
  add("/domsem.md", "/downloads/complete-en.md", 301);

  return rules;
}

