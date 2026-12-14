// Redirect rules, derived from the curriculum so permanent links and old URLs
// follow units wherever they move.
import { CurriculumIndex, routes, type Curriculum } from "@domsem/curriculum";

export interface Rule {
  from: string;
  to: string;
  status: 301;
  /** True for URLs of the v0.1 site. */
  legacy: boolean;
}

/** v0.1 part pages, which have no single successor unit. */
const LEGACY_PARTS: Record<string, string> = {
  "/part-i-preschool/": routes.stage("infancy"),
  "/part-ii-primary/": routes.stage("early-primary"),
  "/part-iii-secondary/": routes.stage("early-adolescence"),
  "/part-iv-adulthood/": routes.stage("adult-children"),
};

export function redirectRules(curriculum: Curriculum, locale: string): Rule[] {
  const index = new CurriculumIndex(curriculum, locale);
  const rules: Rule[] = [];
  const add = (from: string, to: string, legacy: boolean) => {
    rules.push({ from, to, status: 301, legacy });
    if (from.endsWith("/") && from.length > 1) rules.push({ from: from.slice(0, -1), to, status: 301, legacy });
  };

  for (const u of index.units) {
    const to = routes.unit(u.meta.slug);
    // Permanent link. A later rename is followed through previous_slugs.
    add(routes.permalink(u.meta.id), to, false);
    for (const old of u.meta.previous_slugs) add(routes.unit(old), to, false);
    for (const path of u.meta.legacy?.paths ?? []) add(path, to, true);
  }
  for (const p of curriculum.pages.filter((p) => p.meta.locale === locale)) {
    for (const path of p.meta.legacy?.paths ?? []) add(path, routes.page(p.meta.slug), true);
  }
  for (const [from, to] of Object.entries(LEGACY_PARTS)) add(from, to, true);
  add("/domsem.md", routes.edition("complete-en"), true);
  return rules;
}
