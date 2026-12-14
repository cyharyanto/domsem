import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { loadCurriculum, validateCurriculum, renderMarkdown, CurriculumIndex, citation, type Problem } from "../src/index.ts";
import { newId } from "../src/new-id.ts";
import { parse as parseYaml } from "yaml";

const repoRoot = resolve(import.meta.dirname, "../../..");

const spine = `
stages:
  - { id: foundations, label: Before, ages: Before, focus: F }
  - { id: infancy, label: Infancy, ages: 0-1, focus: I }
domains:
  - { id: theology, label: Theology }
`;

function unit(fields: Record<string, string>, body = "Text.\n"): string {
  const meta = {
    id: "f000000001",
    slug: "one",
    title: '"One"',
    locale: "en",
    audience: "[parent]",
    contract: "legacy-v0.1",
    stages: "[foundations]",
    domains: "[theology]",
    review: "\n  status: unreviewed-draft",
    license: "CC-BY-NC-4.0",
    ...fields,
  };
  return `---\n${Object.entries(meta).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n${body}`;
}

/** Builds a throwaway repository with the given curriculum files. */
function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "domsem-"));
  for (const [path, content] of Object.entries({ "curriculum/spine.yaml": spine, ...files })) {
    const full = join(root, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

function problemsFor(files: Record<string, string>): Problem[] {
  const { curriculum, problems } = loadCurriculum(fixture(files));
  return [...problems, ...validateCurriculum(curriculum)];
}

const messages = (ps: Problem[]) => ps.map((p) => p.message).join("\n");

describe("the published curriculum", () => {
  it("has no errors or warnings", () => {
    const { curriculum, problems } = loadCurriculum(repoRoot);
    expect(problems).toEqual([]);
    expect(validateCurriculum(curriculum)).toEqual([]);
    expect(curriculum.units.length).toBeGreaterThan(0);
  });

  it("puts every unit in the complete edition exactly once", () => {
    const { curriculum } = loadCurriculum(repoRoot);
    const edition = curriculum.editions.find((e) => e.id === "complete-en")!;
    const ids = edition.sections.flatMap((s) => s.units).sort();
    expect(ids).toEqual(curriculum.units.map((u) => u.meta.id).sort());
  });
});

describe("validation", () => {
  it("accepts a minimal valid unit", () => {
    expect(problemsFor({ "curriculum/foundations/one.md": unit({}) })).toEqual([]);
  });

  it("rejects malformed metadata", () => {
    const ps = problemsFor({ "curriculum/foundations/one.md": unit({ id: "unit-1", extra: "x" }) });
    expect(messages(ps)).toMatch(/unit ids are 10 lowercase hex characters/);
    expect(messages(ps)).toMatch(/extra/);
  });

  it("rejects duplicate ids and slugs within a locale, but allows translations", () => {
    const dup = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/two.md": unit({}),
    });
    expect(messages(dup)).toMatch(/id f000000001 \(en\) already used/);
    expect(messages(dup)).toMatch(/slug one \(en\) is also used by/);

    const translated = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/one.id.md": unit({ locale: "id" }),
    });
    expect(translated).toEqual([]);
  });

  it("keeps current and previous slugs unique, so old URLs stay unambiguous", () => {
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "f000000001", slug: "a", previous_slugs: "[old-a, a]" }),
      "curriculum/foundations/b.md": unit({ id: "f000000002", slug: "b", previous_slugs: "[old-a]" }),
    });
    const m = messages(ps);
    expect(m).toMatch(/previous slug a is listed twice or equals the current slug/);
    expect(m).toMatch(/slug old-a \(en\) is also used by/);

    const ok = problemsFor({ "curriculum/foundations/a.md": unit({ slug: "a", previous_slugs: "[old-a]" }) });
    expect(ok).toEqual([]);
  });

  it("rejects unknown stages, domains, sources and units", () => {
    const ps = problemsFor({
      "curriculum/foundations/one.md": unit({
        stages: "[nowhere]",
        domains: "[alchemy]",
        sources: "[missing-doc]",
        prerequisites: "[f000000999]",
        related: "[f000000001]",
      }),
    });
    const m = messages(ps);
    expect(m).toMatch(/unknown stage nowhere/);
    expect(m).toMatch(/unknown domain alchemy/);
    expect(m).toMatch(/unknown source missing-doc/);
    expect(m).toMatch(/prerequisites lists f000000999, which has no en unit/);
    expect(m).toMatch(/related lists the unit itself/);
  });

  it("finds prerequisite cycles", () => {
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "f000000001", slug: "a", prerequisites: "[f000000002]" }),
      "curriculum/foundations/b.md": unit({ id: "f000000002", slug: "b", prerequisites: "[f000000003]" }),
      "curriculum/foundations/c.md": unit({ id: "f000000003", slug: "c", prerequisites: "[f000000001]" }),
    });
    expect(messages(ps)).toMatch(/prerequisite cycle: f000000001 -> f000000002 -> f000000003 -> f000000001/);
  });

  it("holds unit-v1 units to the parent-first contract", () => {
    const ps = problemsFor({
      "curriculum/foundations/one.md": unit({ contract: "unit-v1", audience: "[child]" }),
    });
    const m = messages(ps);
    for (const field of ["written for parents", "summary", "capabilities", "source record", "name their author"]) {
      expect(m).toContain(field);
    }
  });

  it("checks authors, and that cited and listed sources agree", () => {
    const record = (id: string) => `id: ${id}\ntitle: T\nshort: "*T*"\nauthority: magisterium\nusage: paraphrase-only\nread: full-text\n`;
    const m = messages(
      problemsFor({
        "curriculum/sources/a.yaml": record("a"),
        "curriculum/sources/b.yaml": record("b"),
        "curriculum/foundations/one.md": unit({ sources: "[b]", authors: "[nobody]" }, "Text (@a 1).\n"),
      }),
    );
    expect(m).toContain("unknown author nobody");
    expect(m).toContain("cites a without listing it in sources");
    expect(m).toContain("lists source b but never cites it");
  });

  it("checks Markdown bodies", () => {
    const body = [
      "# Title again",
      "",
      "<div>raw</div>",
      "",
      "Cited[^1] and missing[^2]. Left over {{ site.baseurl }}.",
      "",
      "See [two](unit:f000000404) and [bad](unit:nope).",
      "",
      "[^1]: Used.",
      "[^3]: Never cited.",
    ].join("\n");
    const m = messages(problemsFor({ "curriculum/foundations/one.md": unit({}, body) }));
    expect(m).toMatch(/level-1 heading/);
    expect(m).toMatch(/raw HTML/);
    expect(m).toMatch(/\[\^2\] is cited but not defined/);
    expect(m).toMatch(/\[\^3\] is defined but never cited/);
    expect(m).toMatch(/template syntax/);
    expect(m).toMatch(/unknown unit f000000404/);
    expect(m).toMatch(/malformed unit link unit:nope/);
  });

  it("reports a YAML syntax error in frontmatter instead of crashing", () => {
    const ps = problemsFor({ "curriculum/foundations/one.md": "---\nid: [unclosed\n---\nText.\n" });
    expect(ps).toHaveLength(1);
    expect(ps[0]).toMatchObject({ severity: "error", file: "curriculum/foundations/one.md" });
    expect(ps[0]!.message).toMatch(/invalid YAML/);
  });

  it("resolves cross-references within the unit's own locale", () => {
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "f000000001", slug: "a", locale: "id", prerequisites: "[f000000002]" }),
      "curriculum/foundations/b.md": unit({ id: "f000000002", slug: "b" }),
    });
    expect(messages(ps)).toMatch(/prerequisites lists f000000002, which has no id unit/);
  });

  it("keeps page slugs off the site's own routes", () => {
    const page = "---\nslug: search\ntitle: Search\nlocale: en\nlicense: CC-BY-NC-4.0\n---\nText.\n";
    expect(messages(problemsFor({ "curriculum/pages/search.md": page }))).toMatch(/page slug search is reserved/);
  });

  it("rejects a legacy URL claimed twice", () => {
    const legacy = '\n  label: "Old"\n  paths: ["/old/"]';
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "f000000001", slug: "a", legacy }),
      "curriculum/foundations/b.md": unit({ id: "f000000002", slug: "b", legacy }),
    });
    expect(messages(ps)).toMatch(/legacy path \/old\/ is also claimed/);
  });

  it("checks editions against units", () => {
    const ps = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/two.md": unit({ id: "f000000002", slug: "two" }),
      "curriculum/editions/e.yaml": "id: e\ntitle: E\nlocale: en\nsections:\n  - { title: S, units: [f000000001, f000000001, f000000009] }\n",
    });
    const m = messages(ps);
    expect(m).toMatch(/duplicate unit f000000001/);
    expect(m).toMatch(/no en unit with id f000000009/);
    expect(ps.find((p) => p.message.includes("not included"))?.severity).toBe("warning");
  });
});

describe("citing a unit", () => {
  const m = { id: "f000000001", title: "T", review: { status: "unreviewed-draft" as const, history: [] } };
  const at = { version: "1.0.0", year: "2026" };
  it("names one, two or more authors as APA does", () => {
    expect(citation(m, { ...at, authors: ["A, B."] })).toMatch(/^A, B\. \(2026\)/);
    expect(citation(m, { ...at, authors: ["A, B.", "C, D."] })).toMatch(/^A, B\., & C, D\. \(2026\)/);
    expect(citation(m, { ...at, authors: ["A, B.", "C, D.", "E, F."] })).toMatch(/^A, B\., C, D\., & E, F\. \(2026\)/);
    expect(citation(m, at)).toMatch(/^Formed Parents \(2026\)/);
  });
});

describe("unit ids", () => {
  it("never repeat an id that is already taken", () => {
    const taken = new Set(Array.from({ length: 50 }, () => newId()));
    for (let i = 0; i < 200; i++) expect(taken.has(newId(taken))).toBe(false);
  });

  it("are generated as 10 hex characters that YAML reads as text", () => {
    const ids = Array.from({ length: 2000 }, () => newId());
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{10}$/);
      expect(typeof parseYaml(`id: ${id}`).id).toBe("string");
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("explain a value YAML read as a number", () => {
    const ps = problemsFor({ "curriculum/foundations/one.md": unit({ id: "1234567890" }) });
    expect(messages(ps)).toMatch(/unit ids are text; generate one with pnpm new-id/);
  });
});

describe("rendering", () => {
  it("resolves unit links, renders footnotes and drops raw HTML", () => {
    const out = renderMarkdown("## Part\n\nSee [it](unit:f000000002#x).[^1]\n\n<script>alert(1)</script>\n\n[^1]: Source.\n", {
      unitHref: (id) => (id === "f000000002" ? "/units/two/" : undefined),
    });
    expect(out.html).toContain('href="/units/two/#x"');
    expect(out.html).toContain(">References</h2>");
    expect(out.html).not.toContain("<script");
    expect(out.headings).toEqual([{ id: "part", text: "Part" }]);
  });
});

describe("index", () => {
  it("walks prerequisites transitively and relates units both ways", () => {
    const { curriculum } = loadCurriculum(
      fixture({
        "curriculum/foundations/a.md": unit({ id: "f000000001", slug: "a" }),
        "curriculum/foundations/b.md": unit({ id: "f000000002", slug: "b", prerequisites: "[f000000001]" }),
        "curriculum/stages/c.md": unit({ id: "f000000003", slug: "c", stages: "[infancy]", prerequisites: "[f000000002]", related: "[f000000001]" }),
      }),
    );
    const index = new CurriculumIndex(curriculum, "en");
    expect(index.prerequisiteClosure("f000000003").map((u) => u.meta.id)).toEqual(["f000000002", "f000000001"]);
    expect(index.related("f000000001").map((u) => u.meta.id)).toEqual(["f000000003"]);
    expect(index.dependents("f000000001").map((u) => u.meta.id)).toEqual(["f000000002"]);
    expect(index.inStage("infancy").map((u) => u.meta.id)).toEqual(["f000000003"]);
  });
});
