// Cross-file integrity: identifiers, the prerequisite graph, references into
// the spine and source registry, editions, legacy URLs and Markdown bodies.
// Automated checks establish structure only. They cannot certify doctrine.
import { SPINE_FILE, type Curriculum } from "./load.ts";
import type { Problem } from "./problems.ts";
import { lintMarkdown } from "./markdown.ts";
import { SCRIPTURE_SOURCE, prepareBody, sourcesById } from "./citations.ts";
import { checkImages } from "./images.ts";
import { RESERVED_SLUGS } from "./routes.ts";

export function validateCurriculum(c: Curriculum): Problem[] {
  const problems: Problem[] = [];
  const err = (file: string, message: string) => problems.push({ severity: "error", file, message });
  const warn = (file: string, message: string) => problems.push({ severity: "warning", file, message });

  /** Ids in a list that occur more than once, reported against `file`. */
  const unique = (file: string, kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) err(file, `duplicate ${kind} ${id}`);
      seen.add(id);
    }
    return seen;
  };

  const stageIds = unique(SPINE_FILE, "stage", c.spine.stages.map((s) => s.id));
  const domainIds = unique(SPINE_FILE, "domain", c.spine.domains.map((d) => d.id));
  const sourceIds = new Set<string>();
  for (const s of c.sources) {
    if (sourceIds.has(s.id)) err(s.file, `duplicate source ${s.id}`);
    sourceIds.add(s.id);
  }
  const sourceById = sourcesById(c);
  const authorIds = unique("curriculum/authors", "author", c.authors.map((a) => a.id));

  // Units are identified by id within a locale; translations share the id.
  // Cross-references resolve within the referring unit's locale.
  const unitFile = new Map<string, string>();
  const key = (id: string, locale: string) => `${id}@${locale}`;
  for (const u of c.units) {
    const k = key(u.meta.id, u.meta.locale);
    if (unitFile.has(k)) err(u.file, `id ${u.meta.id} (${u.meta.locale}) already used by ${unitFile.get(k)}`);
    else unitFile.set(k, u.file);
  }
  const exists = (locale: string) => (id: string) => unitFile.has(key(id, locale));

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
      const k = key(slug, u.meta.locale);
      const owner = slugOwner.get(k);
      if (owner) err(u.file, `slug ${slug} (${u.meta.locale}) is also used by ${owner}`);
      else slugOwner.set(k, u.file);
    }
  }

  for (const u of c.units) {
    const m = u.meta;
    const inLocale = exists(m.locale);
    for (const s of m.stages) if (!stageIds.has(s)) err(u.file, `unknown stage ${s}`);
    for (const d of m.domains) if (!domainIds.has(d)) err(u.file, `unknown domain ${d}`);
    for (const s of m.sources) if (!sourceIds.has(s)) err(u.file, `unknown source ${s}`);
    for (const field of ["prerequisites", "related"] as const) {
      for (const id of m[field]) {
        if (id === m.id) err(u.file, `${field} lists the unit itself`);
        else if (!inLocale(id)) err(u.file, `${field} lists ${id}, which has no ${m.locale} unit`);
      }
    }
    for (const a of m.authors) if (!authorIds.has(a)) err(u.file, `unknown author ${a}`);
    for (const message of lintMarkdown(u.body, inLocale)) err(u.file, message);

    // Every reference resolves to a listed source, and every listed source is cited.
    const prepared = prepareBody(u.body, sourceById);
    for (const message of prepared.problems) err(u.file, message);
    for (const message of checkImages(c.root, u.file, u.body)) err(u.file, message);
    for (const id of prepared.cited) {
      if (!m.sources.includes(id)) err(u.file, `cites ${id === SCRIPTURE_SOURCE ? `Scripture (${id})` : id} without listing it in sources`);
    }
    for (const id of m.sources) if (!prepared.cited.includes(id)) err(u.file, `lists source ${id} but never cites it`);
  }

  const pageSlugs = new Set<string>();
  for (const p of c.pages) {
    for (const message of lintMarkdown(p.body, exists(p.meta.locale))) err(p.file, message);
    for (const message of prepareBody(p.body, sourceById).problems) err(p.file, message);
    for (const message of checkImages(c.root, p.file, p.body)) err(p.file, message);
    const k = key(p.meta.slug, p.meta.locale);
    if (pageSlugs.has(k)) err(p.file, `page slug ${p.meta.slug} (${p.meta.locale}) is used twice`);
    pageSlugs.add(k);
    if ((RESERVED_SLUGS as readonly string[]).includes(p.meta.slug)) err(p.file, `page slug ${p.meta.slug} is reserved for the site's own routes`);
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
    const ids = e.sections.flatMap((s) => s.units);
    unique(e.file, "unit", ids);
    for (const id of ids) {
      if (!exists(e.locale)(id)) err(e.file, `no ${e.locale} unit with id ${id}`);
      inEdition.add(key(id, e.locale));
    }
  }
  for (const u of c.units) {
    if (c.editions.some((e) => e.locale === u.meta.locale) && !inEdition.has(key(u.meta.id, u.meta.locale))) {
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
