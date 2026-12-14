import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { loadValidCurriculum, lintMarkdown } from "@domsem/curriculum";
import { adaptBody, compileEdition, unitMarkdown } from "../src/compile.ts";

const root = resolve(import.meta.dirname, "../../..");
const release = { version: "9.9.9", revision: "test" };

describe("compiled editions", () => {
  const curriculum = loadValidCurriculum(root);
  const edition = curriculum.editions.find((e) => e.id === "complete-en")!;
  const md = compileEdition(curriculum, edition, release);
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, "");

  it("contains every unit exactly once, in reading order", () => {
    const titles = edition.sections.flatMap((s) => s.units).map((id) => curriculum.units.find((u) => u.meta.id === id)!.meta.title);
    const positions = titles.map((t) => body.indexOf(`\n## ${t}\n`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const t of titles) expect(body.split(`\n## ${t}\n`).length - 1, t).toBe(1);
  });

  it("is well-formed: every footnote resolves and none collide across units", () => {
    // Level-1 headings are the edition's own parts, so only check the rest.
    const problems = lintMarkdown(body, () => true).filter((m) => !m.startsWith("level-1 heading"));
    expect(problems).toEqual([]);
  });

  it("states provenance, licence and permanent links", () => {
    expect(md).toContain("version 9.9.9 (revision `test`)");
    expect(md).toContain("CC BY-NC 4.0");
    expect(md).toMatch(/Permanent link: https:\/\/formedparents\.org\/u\/[0-9a-f]{10}\//);
  });
});

describe("unit Markdown", () => {
  it("leads with metadata, review status and citation", () => {
    const curriculum = loadValidCurriculum(root);
    const unit = curriculum.units.find((u) => u.meta.slug === "who-made-me")!;
    const md = unitMarkdown(curriculum, unit, { ...release, lastChanged: "2026-12-14T00:00:00+11:00" });
    expect(md).toMatch(/^---\ntitle: "Who Made Me, and Why\?"\nid: "2ff8ba63ea"\npermalink: https:\/\/formedparents\.org\/u\/2ff8ba63ea\//);
    expect(md).toContain("review_status: unreviewed-draft");
    expect(md).toContain("> **Unreviewed draft.**");
    expect(md).toContain("> Cite as: Formed Parents (2026). Who Made Me, and Why? [Unit 2ff8ba63ea, version 9.9.9, unreviewed draft]. https://formedparents.org/u/2ff8ba63ea/");
    expect(lintMarkdown(md.replace(/^---\n[\s\S]*?\n---\n/, ""), () => true).filter((m) => !m.startsWith("level-1 heading"))).toEqual([]);
  });
});

describe("adaptBody", () => {
  const unitUrl = (id: string) => `https://x/u/${id}/`;

  it("nests headings, namespaces footnotes and absolutises unit links", () => {
    const out = adaptBody("## A\n\nx[^1] [y](unit:f000000003#h)\n\n[^1]: S.", { headingShift: 1, footnotePrefix: "f000000002", unitUrl });
    expect(out).toBe("### A\n\nx[^f000000002-1] [y](https://x/u/f000000003/#h)\n\n[^f000000002-1]: S.");
  });

  it("leaves code, inline code and look-alike text untouched", () => {
    const src = [
      "Text with `inline [^1]` code.[^1]",
      "",
      "~~~",
      "```",
      "## not a heading[^1]",
      "```",
      "~~~",
      "",
      "````md",
      "```",
      "[x](unit:f000000003)",
      "````",
      "",
      "[^1]: Real.",
    ].join("\n");
    const out = adaptBody(src, { headingShift: 1, footnotePrefix: "p", unitUrl });
    expect(out).toBe(src.replace("code.[^1]", "code.[^p-1]").replace("[^1]: Real.", "[^p-1]: Real."));
  });

  it("resolves reference-style unit links, even when the link text repeats the target", () => {
    const out = adaptBody("See [unit:f000000003][r].\n\n[r]: unit:f000000003", { headingShift: 0, unitUrl });
    expect(out).toBe("See [unit:f000000003][r].\n\n[r]: https://x/u/f000000003/");
    const inline = adaptBody("[unit:f000000003](unit:f000000003)", { headingShift: 0, unitUrl });
    expect(inline).toBe("[unit:f000000003](https://x/u/f000000003/)");
  });

  it("refuses to nest a heading deeper than level 6", () => {
    expect(() => adaptBody("###### Deep", { headingShift: 1, unitUrl })).toThrow(/deeper than level 6/);
  });
});
