// Reads curriculum/ from disk into typed records. Schema failures are
// collected as problems, not thrown, so one run reports every broken file.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse as parseYaml } from "yaml";
import type { z } from "zod";
import { Edition, PageMeta, SourceRecord, Spine, UnitMeta } from "./schema.ts";
import type { Problem } from "./problems.ts";

export interface Doc<M> {
  meta: M;
  body: string;
  /** Path relative to the repository root, with forward slashes. */
  file: string;
}

export interface Curriculum {
  root: string;
  spine: Spine;
  units: Doc<UnitMeta>[];
  pages: Doc<PageMeta>[];
  sources: SourceRecord[];
  editions: Edition[];
}

export interface Loaded {
  curriculum: Curriculum;
  problems: Problem[];
}

/** Directories under curriculum/ that hold units. */
const UNIT_DIRS = ["foundations", "stages", "resources"];

function walk(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) return walk(full, ext);
      return full.endsWith(ext) ? [full] : [];
    });
}

export function splitFrontmatter(src: string): { data: unknown; body: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return null;
  return { data: parseYaml(m[1]!), body: src.slice(m[0].length) };
}

function formatZod(error: z.ZodError): string {
  return error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join("; ");
}

export function loadCurriculum(root: string): Loaded {
  const base = join(root, "curriculum");
  const problems: Problem[] = [];
  const rel = (p: string) => relative(root, p).split(sep).join("/");

  function readYaml<S extends z.ZodType>(file: string, schema: S): z.infer<S> | undefined {
    let data: unknown;
    try {
      data = parseYaml(readFileSync(file, "utf8"));
    } catch (e) {
      problems.push({ severity: "error", file: rel(file), message: `invalid YAML: ${(e as Error).message}` });
      return undefined;
    }
    const r = schema.safeParse(data);
    if (!r.success) problems.push({ severity: "error", file: rel(file), message: formatZod(r.error) });
    return r.success ? r.data : undefined;
  }

  function readDocs<S extends z.ZodType>(files: string[], schema: S): Doc<z.infer<S>>[] {
    const out: Doc<z.infer<S>>[] = [];
    for (const file of files) {
      const split = splitFrontmatter(readFileSync(file, "utf8"));
      if (!split) {
        problems.push({ severity: "error", file: rel(file), message: "missing YAML frontmatter" });
        continue;
      }
      const r = schema.safeParse(split.data);
      if (!r.success) {
        problems.push({ severity: "error", file: rel(file), message: formatZod(r.error) });
        continue;
      }
      out.push({ meta: r.data, body: split.body, file: rel(file) });
    }
    return out;
  }

  const spine = readYaml(join(base, "spine.yaml"), Spine) ?? { stages: [], domains: [] };
  const units = readDocs(UNIT_DIRS.flatMap((d) => walk(join(base, d), ".md")), UnitMeta);
  const pages = readDocs(walk(join(base, "pages"), ".md"), PageMeta);
  const sources = walk(join(base, "sources"), ".yaml").flatMap((f) => readYaml(f, SourceRecord) ?? []);
  const editions = walk(join(base, "editions"), ".yaml").flatMap((f) => readYaml(f, Edition) ?? []);

  return { curriculum: { root, spine, units, pages, sources, editions }, problems };
}
