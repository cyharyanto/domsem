// Cross-file integrity: identifiers, the prerequisite graph, references into
// the spine and source registry, editions, legacy URLs and Markdown bodies.
// Automated checks establish structure only. They cannot certify doctrine.
import type { Curriculum } from "./load.ts";
import type { Problem } from "./problems.ts";
import { lintMarkdown } from "./markdown.ts";

export function validateCurriculum(c: Curriculum): Problem[] {
  const problems: Problem[] = [];
  const err = (file: string, message: string) => problems.push({ severity: "error", file, message });
  const warn = (file: string, message: string) => problems.push({ severity: "warning", file, message });

  const spineFile = "curriculum/spine.yaml";
  const stageIds = new Set<string>();
  for (const s of c.spine.stages) {
    if (stageIds.has(s.id)) err(spineFile, `duplicate stage ${s.id}`);
    stageIds.add(s.id);
  }
  const domainIds = new Set<string>();
  for (const d of c.spine.domains) {
    if (domainIds.has(d.id)) err(spineFile, `duplicate domain ${d.id}`);
    domainIds.add(d.id);
  }

  const sourceIds = new Set<string>();
  for (const s of c.sources) {
    if (sourceIds.has(s.id)) err("curriculum/sources", `duplicate source ${s.id}`);
    sourceIds.add(s.id);
  }

  // A unit id may appear once per locale (translations share the id).
  const byIdLocale = new Map<string, string>();
  const unitIds = new Set<string>();
  for (const u of c.units) {
    const key = `${u.meta.id}@${u.meta.locale}`;
    if (byIdLocale.has(key)) err(u.file, `id ${u.meta.id} (${u.meta.locale}) already used by ${byIdLocale.get(key)}`);
    byIdLocale.set(key, u.file);
    unitIds.add(u.meta.id);
  }

  // A slug, once published, keeps resolving: current and previous slugs share
  // one namespace per locale.
  const slugOwner = new Map<string, string>();
  for (const u of c.units) {
    const own = [u.meta.slug, ...u.meta.previous_slugs];
    for (const [i, slug] of own.entries()) {
      if (own.indexOf(slug) !== i) {
        err(u.file, `previous slug ${slug} is listed twice or equals the current slug`);
        continue;
      }
      const key = `${slug}@${u.meta.locale}`;
      const owner = slugOwner.get(key);
      if (owner) err(u.file, `slug ${slug} (${u.meta.locale}) is also used by ${owner}`);
      else slugOwner.set(key, u.file);
    }
  }

  for (const u of c.units) {
    const m = u.meta;
    for (const s of m.stages) if (!stageIds.has(s)) err(u.file, `unknown stage ${s}`);
    for (const d of m.domains) if (!domainIds.has(d)) err(u.file, `unknown domain ${d}`);
    for (const s of m.sources) if (!sourceIds.has(s)) err(u.file, `unknown source ${s}`);
    for (const field of ["prerequisites", "related"] as const) {
      for (const id of m[field]) {
        if (id === m.id) err(u.file, `${field} lists the unit itself`);
        else if (!unitIds.has(id)) err(u.file, `${field} lists unknown unit ${id}`);
      }
    }
    for (const message of lintMarkdown(u.body, (id) => unitIds.has(id))) err(u.file, message);
  }

  for (const p of c.pages) {
    for (const message of lintMarkdown(p.body, (id) => unitIds.has(id))) err(p.file, message);
  }
  const pageSlugs = new Set<string>();
  for (const p of c.pages) {
    const key = `${p.meta.slug}@${p.meta.locale}`;
    if (pageSlugs.has(key)) err(p.file, `page slug ${p.meta.slug} (${p.meta.locale}) is used twice`);
    pageSlugs.add(key);
  }

  for (const cycle of prerequisiteCycles(c)) {
    err(c.units.find((u) => u.meta.id === cycle[0])!.file, `prerequisite cycle: ${cycle.join(" -> ")}`);
  }

  const legacyOwner = new Map<string, string>();
  for (const d of [...c.units, ...c.pages]) {
    for (const path of d.meta.legacy?.paths ?? []) {
      if (legacyOwner.has(path)) err(d.file, `legacy path ${path} is also claimed by ${legacyOwner.get(path)}`);
      legacyOwner.set(path, d.file);
    }
  }

  const inEdition = new Set<string>();
  for (const e of c.editions) {
    const file = `curriculum/editions/${e.id}.yaml`;
    const seen = new Set<string>();
    for (const s of e.sections) {
      for (const id of s.units) {
        if (seen.has(id)) err(file, `unit ${id} appears twice`);
        seen.add(id);
        if (!byIdLocale.has(`${id}@${e.locale}`)) err(file, `no ${e.locale} unit with id ${id}`);
        inEdition.add(`${id}@${e.locale}`);
      }
    }
  }
  for (const u of c.units) {
    if (c.editions.some((e) => e.locale === u.meta.locale) && !inEdition.has(`${u.meta.id}@${u.meta.locale}`)) {
      warn(u.file, `not included in any ${u.meta.locale} edition`);
    }
  }

  return problems;
}

/** Each cycle in the prerequisite graph, as a closed path of unit ids. */
export function prerequisiteCycles(c: Curriculum): string[][] {
  const edges = new Map<string, string[]>();
  for (const u of c.units) edges.set(u.meta.id, [...(edges.get(u.meta.id) ?? []), ...u.meta.prerequisites]);

  const cycles: string[][] = [];
  const state = new Map<string, "visiting" | "done">();
  const stack: string[] = [];
  const visit = (id: string) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "visiting") {
      cycles.push([...stack.slice(stack.indexOf(id)), id]);
      return;
    }
    state.set(id, "visiting");
    stack.push(id);
    for (const next of edges.get(id) ?? []) if (edges.has(next)) visit(next);
    stack.pop();
    state.set(id, "done");
  };
  for (const id of [...edges.keys()].sort()) visit(id);
  return cycles;
}
