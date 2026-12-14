// The forwarding pages for the old site, built from the real curriculum.
import { describe, expect, it } from "vitest";
import { PUBLICATION, findRepoRoot, loadValidCurriculum } from "@domsem/curriculum";
import { redirectRules } from "../scripts/redirects.ts";
import { legacyPages } from "../scripts/legacy-pages.ts";

const rules = redirectRules(loadValidCurriculum(findRepoRoot(import.meta.dirname)), PUBLICATION.locale);

describe("legacy forwarding pages", () => {
  const files = legacyPages(rules);

  it("forward every old page instantly to its own new address, and name it canonical", () => {
    const page = files.get("part-ii-primary/year-01/index.html")!;
    expect(page).toContain('<meta http-equiv="refresh" content="0; url=https://formedparents.org/units/who-made-me/">');
    expect(page).toContain('<link rel="canonical" href="https://formedparents.org/units/who-made-me/">');
    for (const r of rules.filter((r) => r.legacy && r.from.endsWith("/"))) {
      expect(files.get(`${r.from.slice(1)}index.html`), r.from).toContain(`url=${new URL(r.to, PUBLICATION.origin).href}"`);
    }
  });

  it("include a home page, a catch-all and no Jekyll processing", () => {
    expect(files.has("index.html")).toBe(true);
    expect(files.has("404.html")).toBe(true);
    expect(files.get(".nojekyll")).toBe("");
  });
});

describe("redirect rules", () => {
  it("are permanent, and cover permanent links and old URLs", () => {
    expect(rules.every((r) => r.status === 301)).toBe(true);
    expect(rules).toContainEqual({ from: "/u/2ff8ba63ea/", to: "/units/who-made-me/", status: 301, legacy: false });
    expect(rules).toContainEqual({ from: "/part-ii-primary/year-01/", to: "/units/who-made-me/", status: 301, legacy: true });
  });
});
