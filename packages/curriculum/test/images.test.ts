import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bodyImages, checkImages, checkSvg, renderMarkdown, svgForPage } from "../src/index.ts";

const GOOD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">
<title>A box</title>
<style>.dg-box{fill:#eee}@media (prefers-color-scheme: dark){.dg-box{fill:#222}}</style>
<defs><marker id="m-head"><path d="M0 0L4 2L0 4z"/></marker></defs>
<rect class="dg-box" x="0" y="0" width="100" height="50"/>
<path d="M0 0L10 10" marker-end="url(#m-head)"/>
</svg>`;

describe("checkSvg", () => {
  it("accepts a diagram that follows the rules", () => {
    expect(checkSvg(GOOD)).toEqual([]);
  });

  it.each([
    ["no viewBox", GOOD.replace(' viewBox="0 0 100 50"', ""), "viewBox"],
    ["a script", GOOD.replace("</svg>", "<script>alert(1)</script></svg>"), "script"],
    ["an event handler", GOOD.replace("<rect ", '<rect onclick="x()" '), "event handler"],
    ["foreignObject", GOOD.replace("</svg>", "<foreignObject/></svg>"), "foreignObject"],
    ["an outside reference", GOOD.replace("</svg>", '<image href="https://example.org/x.png"/></svg>'), "outside itself"],
    ["a style attribute", GOOD.replace("<rect ", '<rect style="fill:red" '), "style attribute"],
    ["no dark mode", GOOD.replace(/@media[^}]*}}/, ""), "dark-mode"],
    ["no title", GOOD.replace("<title>A box</title>", ""), "<title>"],
    ["something before <svg>", `<?xml version="1.0"?>${GOOD}`, "<svg>"],
  ])("reports %s", (_, svg, expected) => {
    expect(checkSvg(svg).join("\n")).toContain(expected);
  });

  it("allows references inside the file", () => {
    expect(checkSvg(GOOD.replace("</svg>", '<use href="#m-head"/></svg>'))).toEqual([]);
  });
});

describe("checkImages", () => {
  const root = mkdtempSync(join(tmpdir(), "images-"));
  mkdirSync(join(root, "foundations", "diagrams"), { recursive: true });
  writeFileSync(join(root, "foundations", "diagrams", "good.svg"), GOOD);
  const check = (body: string) => checkImages(root, "foundations/unit.md", body);

  it("accepts a diagram beside the unit", () => {
    expect(check("![A box](diagrams/good.svg)")).toEqual([]);
  });

  it("requires alt text", () => {
    expect(check("![](diagrams/good.svg)")).toEqual(["image diagrams/good.svg needs alt text that says what it shows"]);
  });

  it("reports a missing file", () => {
    expect(check("![A box](diagrams/missing.svg)")).toEqual(["image diagrams/missing.svg does not exist"]);
  });

  it.each(["https://example.org/x.svg", "diagrams/photo.png", "../other/diagrams/good.svg", "diagrams/Bad_Name.svg"])(
    "accepts only SVG files under diagrams/: %s",
    (src) => {
      expect(check(`![A box](${src})`)).toEqual([`image ${src}: diagrams are SVG files under diagrams/ beside the unit`]);
    },
  );

  it("finds every image in a body", () => {
    expect(bodyImages("Text ![One](diagrams/a.svg) and ![ Two ](diagrams/b.svg)")).toEqual([
      { alt: "One", src: "diagrams/a.svg" },
      { alt: "Two", src: "diagrams/b.svg" },
    ]);
  });
});

describe("svgForPage", () => {
  const page = svgForPage(GOOD, 'A "box" & <more>');

  it("removes the file's own stylesheet", () => {
    expect(page).not.toContain("<style>");
  });

  it("names the diagram by its alt text, escaped", () => {
    expect(page).toMatch(/^<svg role="img" aria-label="A &quot;box&quot; &amp; &lt;more>" class="diagram-svg"/);
    expect(page).toContain("<title>A &quot;box&quot; &amp; &lt;more></title>");
  });
});

describe("rendering diagrams", () => {
  const render = (body: string) =>
    renderMarkdown(body, { unitHref: () => undefined, inlineImage: (src, alt) => (src === "diagrams/good.svg" ? svgForPage(GOOD, alt) : undefined) }).html;

  it("places a diagram that stands alone in a figure", () => {
    const html = render("Before.\n\n![A box](diagrams/good.svg)\n\nAfter.");
    expect(html).toContain('<figure class="diagram"><svg role="img" aria-label="A box"');
    expect(html).not.toContain("<img");
  });

  it("leaves an image inside a sentence as an image", () => {
    expect(render("See ![A box](diagrams/good.svg) here.")).toContain("<img");
  });

  it("still drops raw HTML written in the Markdown", () => {
    const html = render('![A box](diagrams/good.svg)\n\n<script>alert(1)</script>\n\n<div onclick="x()">hi</div>');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
  });
});
