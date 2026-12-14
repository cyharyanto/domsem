import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { loadCurriculum, validateCurriculum, renderMarkdown, CurriculumIndex, type Problem } from "../src/index.ts";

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
    id: "ds-0001",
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
    expect(messages(ps)).toMatch(/unit ids look like ds-0001/);
    expect(messages(ps)).toMatch(/extra/);
  });

  it("rejects duplicate ids and slugs within a locale, but allows translations", () => {
    const dup = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/two.md": unit({}),
    });
    expect(messages(dup)).toMatch(/id ds-0001 \(en\) already used/);
    expect(messages(dup)).toMatch(/slug one \(en\) is also used by/);

    const translated = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/one.id.md": unit({ locale: "id" }),
    });
    expect(translated).toEqual([]);
  });

  it("keeps current and previous slugs unique, so old URLs stay unambiguous", () => {
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "ds-0001", slug: "a", previous_slugs: "[old-a, a]" }),
      "curriculum/foundations/b.md": unit({ id: "ds-0002", slug: "b", previous_slugs: "[old-a]" }),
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
        prerequisites: "[ds-0999]",
        related: "[ds-0001]",
      }),
    });
    const m = messages(ps);
    expect(m).toMatch(/unknown stage nowhere/);
    expect(m).toMatch(/unknown domain alchemy/);
    expect(m).toMatch(/unknown source missing-doc/);
    expect(m).toMatch(/prerequisites lists unknown unit ds-0999/);
    expect(m).toMatch(/related lists the unit itself/);
  });

  it("finds prerequisite cycles", () => {
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "ds-0001", slug: "a", prerequisites: "[ds-0002]" }),
      "curriculum/foundations/b.md": unit({ id: "ds-0002", slug: "b", prerequisites: "[ds-0003]" }),
      "curriculum/foundations/c.md": unit({ id: "ds-0003", slug: "c", prerequisites: "[ds-0001]" }),
    });
    expect(messages(ps)).toMatch(/prerequisite cycle: ds-0001 -> ds-0002 -> ds-0003 -> ds-0001/);
  });

  it("holds unit-v1 units to the parent-first contract", () => {
    const ps = problemsFor({
      "curriculum/foundations/one.md": unit({ contract: "unit-v1", audience: "[child]" }),
    });
    const m = messages(ps);
    for (const field of ["written for parents", "summary", "capabilities", "source record"]) {
      expect(m).toContain(field);
    }
  });

  it("checks Markdown bodies", () => {
    const body = [
      "# Title again",
      "",
      "<div>raw</div>",
      "",
      "Cited[^1] and missing[^2]. Left over {{ site.baseurl }}.",
      "",
      "See [two](unit:ds-0404) and [bad](unit:nope).",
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
    expect(m).toMatch(/unknown unit ds-0404/);
    expect(m).toMatch(/malformed unit link unit:nope/);
  });

  it("rejects a legacy URL claimed twice", () => {
    const legacy = '\n  label: "Old"\n  paths: ["/old/"]';
    const ps = problemsFor({
      "curriculum/foundations/a.md": unit({ id: "ds-0001", slug: "a", legacy }),
      "curriculum/foundations/b.md": unit({ id: "ds-0002", slug: "b", legacy }),
    });
    expect(messages(ps)).toMatch(/legacy path \/old\/ is also claimed/);
  });

  it("checks editions against units", () => {
    const ps = problemsFor({
      "curriculum/foundations/one.md": unit({}),
      "curriculum/foundations/two.md": unit({ id: "ds-0002", slug: "two" }),
      "curriculum/editions/e.yaml": "id: e\ntitle: E\nlocale: en\nsections:\n  - { title: S, units: [ds-0001, ds-0001, ds-0009] }\n",
    });
    const m = messages(ps);
    expect(m).toMatch(/unit ds-0001 appears twice/);
    expect(m).toMatch(/no en unit with id ds-0009/);
    expect(ps.find((p) => p.message.includes("not included"))?.severity).toBe("warning");
  });
});

describe("rendering", () => {
  it("resolves unit links, renders footnotes and drops raw HTML", () => {
    const out = renderMarkdown("## Part\n\nSee [it](unit:ds-0002#x).[^1]\n\n<script>alert(1)</script>\n\n[^1]: Source.\n", {
      unitHref: (id) => (id === "ds-0002" ? "/units/two/" : undefined),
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
        "curriculum/foundations/a.md": unit({ id: "ds-0001", slug: "a" }),
        "curriculum/foundations/b.md": unit({ id: "ds-0002", slug: "b", prerequisites: "[ds-0001]" }),
        "curriculum/stages/c.md": unit({ id: "ds-0003", slug: "c", stages: "[infancy]", prerequisites: "[ds-0002]", related: "[ds-0001]" }),
      }),
    );
    const index = new CurriculumIndex(curriculum, "en");
    expect(index.prerequisiteClosure("ds-0003").map((u) => u.meta.id)).toEqual(["ds-0002", "ds-0001"]);
    expect(index.related("ds-0001").map((u) => u.meta.id)).toEqual(["ds-0003"]);
    expect(index.dependents("ds-0001").map((u) => u.meta.id)).toEqual(["ds-0002"]);
    expect(index.inStage("infancy").map((u) => u.meta.id)).toEqual(["ds-0003"]);
  });
});
