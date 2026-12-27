// Properties of the built site. Run after `pnpm build`.
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parse as parseJsonc } from "./jsonc.ts";

const web = resolve(import.meta.dirname, "..");
const dist = join(web, "dist");

if (!existsSync(join(dist, "index.html"))) {
  throw new Error("dist/ is missing: run `pnpm build` before the site tests");
}

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

const all = files(dist);
const html = all.filter((f) => f.endsWith(".html"));
const pageOf = (f: string) => "/" + relative(dist, f).replace(/index\.html$/, "").replaceAll("\\", "/");
const redirects = readFileSync(join(dist, "_redirects"), "utf8")
  .trim()
  .split("\n")
  .map((l) => l.split(" ")[0]!);

describe("the deployed site needs no Worker", () => {
  const config = parseJsonc(readFileSync(join(web, "wrangler.jsonc"), "utf8")) as Record<string, any>;

  it("serves static assets only, so requests are not metered", () => {
    expect(config.main).toBeUndefined();
    expect(config.assets?.directory).toBe("./dist");
    expect(config.assets?.run_worker_first).toBeUndefined();
  });

  it("gives every path's Content-Security-Policy the base directives", () => {
    // A path-specific policy replaces the base one, so it must keep what the
    // base allows, such as self-hosted fonts.
    const policies = readFileSync(join(dist, "_headers"), "utf8")
      .split("\n")
      .filter((l) => l.trim().startsWith("Content-Security-Policy:"));
    expect(policies.length).toBeGreaterThan(1);
    for (const p of policies) {
      for (const d of ["default-src 'none'", "font-src 'self'", "style-src 'self'", "frame-ancestors 'none'"]) {
        expect(p, p).toContain(d);
      }
    }
  });

  it("lets search compile its WebAssembly, in the page and in its worker", () => {
    const headers = readFileSync(join(dist, "_headers"), "utf8");
    for (const path of ["/search/", "/pagefind/*"]) {
      const block = headers.slice(headers.indexOf(`\n${path}\n`));
      expect(block.split("\n\n")[0], path).toMatch(/Content-Security-Policy: [^\n]*script-src 'self' 'wasm-unsafe-eval'/);
    }
  });

  it("keeps redirects and headers within Cloudflare's static limits", () => {
    expect(redirects.length).toBeLessThanOrEqual(2000);
    const headerRules = readFileSync(join(dist, "_headers"), "utf8").split("\n").filter((l) => /^\//.test(l));
    expect(headerRules.length).toBeLessThanOrEqual(100);
  });
});

describe("pages", () => {
  it("load nothing from other origins", () => {
    for (const f of html) {
      const src = readFileSync(f, "utf8");
      const external = [...src.matchAll(/<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)="(https?:)?\/\/[^"]*"/g)]
        .map((m) => m[0])
        .filter((tag) => !/rel="(?:canonical|license)"/.test(tag));
      expect(external, pageOf(f)).toEqual([]);
    }
  });

  it("contain no inline script or style, which the CSP would block", () => {
    for (const f of html) {
      const src = readFileSync(f, "utf8");
      // JSON-LD is data, which browsers do not execute; anything else must be a file.
      expect(src, pageOf(f)).not.toMatch(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/);
      for (const [, json] of src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        expect(() => JSON.parse(json!), pageOf(f)).not.toThrow();
      }
      expect(src, pageOf(f)).not.toMatch(/<style\b/);
      expect(src, pageOf(f)).not.toMatch(/\sstyle="/);
    }
  });

  it("keep the space between words and inline elements", () => {
    // Astro's HTML compression can drop a line break between text and an
    // element on the next line, gluing words together ("isopen on GitHub").
    for (const f of html) {
      const src = readFileSync(f, "utf8");
      const before = [...src.matchAll(/[^\s>(\[“‘"'—–-]<(?:a|strong|em|code)\b[^>]*>[^<]{0,20}/g)].map((m) => m[0]);
      const after = [...src.matchAll(/[^<]{0,20}<\/(?:a|strong|em|code)>[A-Za-z0-9]/g)].map((m) => m[0]);
      expect([...before, ...after], pageOf(f)).toEqual([]);
    }
  });

  it("show each unit's review status outside anything collapsed", () => {
    for (const f of html.filter((f) => pageOf(f).startsWith("/units/"))) {
      const src = readFileSync(f, "utf8");
      const status = src.indexOf('class="status-line"');
      expect(status, pageOf(f)).toBeGreaterThan(-1);
      const before = src.slice(0, status);
      // Every <details> opened before the status line is closed before it.
      expect((before.match(/<details\b/g) ?? []).length, pageOf(f)).toBe((before.match(/<\/details>/g) ?? []).length);
      expect(src.slice(status, src.indexOf("</p>", status)), pageOf(f)).toMatch(/Unreviewed draft|In review|Editorially reviewed/);
    }
  });

  it("end each unit with an About section that cites its permanent link", () => {
    for (const f of html.filter((f) => pageOf(f).startsWith("/units/"))) {
      const src = readFileSync(f, "utf8");
      expect(src, pageOf(f)).toContain('<a href="#about">About this unit</a>');
      // The share button ships hidden and is revealed by an external script.
      expect(src, pageOf(f)).toMatch(/<button type="button" class="share" data-share data-url="https:\/\/formedparents\.org\/u\/[0-9a-f]{10}\/"[^>]* hidden>/);
      expect(src, pageOf(f)).toContain('<script src="/js/share.js" defer></script>');
      const about = src.slice(src.indexOf('id="about"'));
      // Cited by its authors where it has them, otherwise by the publication.
      expect(about, pageOf(f)).toMatch(/<p class="citation">.+ \(\d{4}\)\. .+ \[Unit [0-9a-f]{10}, version \d+\.\d+\.\d+, [a-z -]+\]\. https:\/\/formedparents\.org\/u\/[0-9a-f]{10}\/<\/p>/);
    }
  });

  it("show an authored unit's byline, sources and stories", () => {
    const src = readFileSync(join(dist, "units/love-that-keeps-growing/index.html"), "utf8");
    expect(src).toContain('<p class="byline">By Christoforus Yoga Haryanto</p>');
    expect(src).toMatch(/<aside class="story" aria-label="Story">/);
    expect(src).toContain("<h3>Sources</h3>");
    expect(src).toMatch(/<p class="citation">Haryanto, C\. Y\. \(\d{4}\)\. Love that keeps growing\. Formed Parents \[/);
    // Citation syntax never reaches the page.
    expect(src).not.toMatch(/\(@[a-z]|\[@[a-z]|:::/);
  });

  it("each tell the reader the site is under construction", () => {
    for (const f of html) {
      expect(readFileSync(f, "utf8"), pageOf(f)).toMatch(/<aside class="site-notice" aria-label="Site status"[^>]*>\s*<p class="wrap">\s*<strong>Under construction\.<\/strong>/);
    }
  });

  it("each have one h1 and headings that never skip a level", () => {
    for (const f of html) {
      const levels = [...readFileSync(f, "utf8").matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
      expect(levels.filter((l) => l === 1).length, pageOf(f)).toBe(1);
      const skips = levels.flatMap((l, i) => (i > 0 && l > levels[i - 1]! + 1 ? [`h${levels[i - 1]} -> h${l}`] : []));
      expect(skips, pageOf(f)).toEqual([]);
    }
  });

  it("each have a language, a title and a canonical URL", () => {
    for (const f of html.filter((f) => !f.endsWith("404.html"))) {
      const src = readFileSync(f, "utf8");
      expect(src, pageOf(f)).toMatch(/<html lang="en">/);
      expect(src, pageOf(f)).toMatch(/<title>[^<]+<\/title>/);
      expect(src, pageOf(f)).toContain(`<link rel="canonical" href="https://formedparents.org${pageOf(f)}">`);
    }
  });

  it("link only to pages, files, redirects and anchors that exist", () => {
    const targets = new Set([...all.map((f) => "/" + relative(dist, f).replaceAll("\\", "/")), ...html.map(pageOf), ...redirects]);
    const idsOf = new Map(html.map((f) => [pageOf(f), new Set([...readFileSync(f, "utf8").matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]))]));
    const broken: string[] = [];
    for (const f of html) {
      const src = readFileSync(f, "utf8");
      for (const [, href] of src.matchAll(/\bhref="([^"]+)"/g)) {
        if (/^(https?:|mailto:)/.test(href!)) continue;
        const [path, hash] = href!.split("#");
        if (path && !targets.has(path)) {
          broken.push(`${pageOf(f)} -> ${path}`);
          continue;
        }
        // Anchors are checked on the page they point to, here or elsewhere.
        const ids = idsOf.get(path || pageOf(f));
        if (hash && ids && !ids.has(hash)) broken.push(`${pageOf(f)} -> ${path}#${hash}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe("generated outputs", () => {
  it("identify the deployed revision", () => {
    const v = JSON.parse(readFileSync(join(dist, "version.json"), "utf8"));
    expect(v.commit).toMatch(/^[0-9a-f]{40}$/);
    const pkg = JSON.parse(readFileSync(join(web, "../../package.json"), "utf8"));
    expect(v.version).toBe(pkg.version);
  });

  it("list every unit in the sitemap", () => {
    const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
    for (const f of html.filter((f) => pageOf(f).startsWith("/units/"))) {
      expect(sitemap).toContain(`<loc>https://formedparents.org${pageOf(f)}</loc>`);
    }
  });

  it("index units for search", () => {
    expect(existsSync(join(dist, "pagefind", "pagefind-entry.json"))).toBe(true);
  });
});
