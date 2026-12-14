// Reads curriculum/ from disk into typed records. Schema failures are
// collected as problems, not thrown, so one run reports every broken file.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { parse as parseYaml } from "yaml";
import type { z } from "zod";
import { AuthorRecord, Edition, PageMeta, SourceRecord, Spine, UnitMeta } from "./schema.ts";
import type { Problem } from "./problems.ts";

export interface Doc<M> {
  meta: M;
  body: string;
  /** Path relative to the repository root, with forward slashes. */
  file: string;
}

/** A record read from a YAML file, with the file it came from. */
export type Located<T> = T & { file: string };

export const SPINE_FILE = "curriculum/spine.yaml";

export interface Curriculum {
  root: string;
  spine: Spine;
  units: Doc<UnitMeta>[];
  pages: Doc<PageMeta>[];
  sources: Located<SourceRecord>[];
  authors: Located<AuthorRecord>[];
  editions: Located<Edition>[];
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

function splitFrontmatter(src: string): { yaml: string; body: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  return m ? { yaml: m[1]!, body: src.slice(m[0].length) } : null;
}

function formatZod(error: z.ZodError): string {
  return error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join("; ");
}

export function loadCurriculum(root: string): Loaded {
  const base = join(root, "curriculum");
  const problems: Problem[] = [];
  const rel = (p: string) => relative(root, p).split(sep).join("/");

  /** Parses YAML text and checks it against a schema, recording any problem against `file`. */
  function parse<S extends z.ZodType>(file: string, text: string, schema: S): z.infer<S> | undefined {
    let data: unknown;
    try {
      data = parseYaml(text);
    } catch (e) {
      problems.push({ severity: "error", file: rel(file), message: `invalid YAML: ${(e as Error).message}` });
      return undefined;
    }
    const r = schema.safeParse(data);
    if (!r.success) problems.push({ severity: "error", file: rel(file), message: formatZod(r.error) });
    return r.success ? r.data : undefined;
  }

  function readYaml<S extends z.ZodType>(file: string, schema: S): Located<z.infer<S>> | undefined {
    const value = parse(file, readFileSync(file, "utf8"), schema);
    return value === undefined ? undefined : { ...value, file: rel(file) };
  }

  function readDocs<S extends z.ZodType>(files: string[], schema: S): Doc<z.infer<S>>[] {
    const out: Doc<z.infer<S>>[] = [];
    for (const file of files) {
      const split = splitFrontmatter(readFileSync(file, "utf8"));
      if (!split) {
        problems.push({ severity: "error", file: rel(file), message: "missing YAML frontmatter" });
        continue;
      }
      const meta = parse(file, split.yaml, schema);
      if (meta !== undefined) out.push({ meta, body: split.body, file: rel(file) });
    }
    return out;
  }

  const spine = readYaml(join(root, SPINE_FILE), Spine) ?? { stages: [], domains: [] };
  const units = readDocs(UNIT_DIRS.flatMap((d) => walk(join(base, d), ".md")), UnitMeta);
  const pages = readDocs(walk(join(base, "pages"), ".md"), PageMeta);
  const sources = walk(join(base, "sources"), ".yaml").flatMap((f) => readYaml(f, SourceRecord) ?? []);
  const authors = walk(join(base, "authors"), ".yaml").flatMap((f) => readYaml(f, AuthorRecord) ?? []);
  const editions = walk(join(base, "editions"), ".yaml").flatMap((f) => readYaml(f, Edition) ?? []);

  return { curriculum: { root, spine, units, pages, sources, authors, editions }, problems };
}
