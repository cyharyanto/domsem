import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { loadValidCurriculum, lintMarkdown } from "@domsem/curriculum";
import { adaptBody, compileEdition } from "../src/compile.ts";

const root = resolve(import.meta.dirname, "../../..");

describe("compiled editions", () => {
  const curriculum = loadValidCurriculum(root);
  const edition = curriculum.editions.find((e) => e.id === "complete-en")!;
  const md = compileEdition(curriculum, edition, { siteUrl: "https://formedparents.org", revision: "test" });
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, "");

  it("contains every unit once, in reading order", () => {
    const titles = edition.sections.flatMap((s) => s.units).map((id) => curriculum.units.find((u) => u.meta.id === id)!.meta.title);
    const positions = titles.map((t) => body.indexOf(`\n## ${t}\n`));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("is well-formed: every footnote resolves and none collide across units", () => {
    // Level-1 headings are the edition's own parts, so only check the rest.
    const problems = lintMarkdown(body, () => true).filter((m) => !m.startsWith("level-1 heading"));
    expect(problems).toEqual([]);
  });

  it("states provenance and licence", () => {
    expect(md).toContain("revision `test`");
    expect(md).toContain("CC BY-NC 4.0");
  });
});

describe("adaptBody", () => {
  it("nests headings, namespaces footnotes and absolutises unit links outside code", () => {
    const out = adaptBody("f000000002", "## A\n\nx[^1] [y](unit:f000000003#h)\n\n```\n## code[^1]\n```\n\n[^1]: S.", (id) => `https://x/${id}/`);
    expect(out).toBe("### A\n\nx[^f000000002-1] [y](https://x/f000000003/#h)\n\n```\n## code[^1]\n```\n\n[^f000000002-1]: S.");
  });
});
