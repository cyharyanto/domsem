// Accessibility check of the built site: axe-core (WCAG 2.0–2.2 A and AA
// rules) in a real browser, in light and dark colour schemes, at phone and
// desktop sizes, with collapsed sections opened and search results shown;
// plus reflow at 320 CSS px, which axe does not test.
//
// Automated checks find only part of what WCAG requires. The manual checks
// are listed in docs/accessibility.md.
//
// Usage: node apps/web/scripts/a11y.ts   (after pnpm build)
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { setViewport, withPage, type Page, type ViewportName } from "./browser.ts";

/** One page of each template, plus the unit with a table and the search page with results. */
const PAGES = ["/", "/stages/", "/stages/early-primary/", "/domains/theology/", "/units/who-made-me/", "/units/what-is-the-mass/", "/units/love-that-keeps-growing/", "/about/", "/privacy/", "/search/"];
const SCHEMES = ["light", "dark"] as const;
const SIZES: ViewportName[] = ["mobile", "desktop"];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SEARCH_QUERY = "Eucharist";

const dist = resolve(import.meta.dirname, "../dist");
if (!existsSync(join(dist, "index.html"))) throw new Error("dist/ is missing: run pnpm build first");
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};

/** Serves dist/ on a free local port. */
function serve(): Promise<{ server: Server; base: string }> {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    let file = join(dist, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file.startsWith(dist) || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      ok({ server, base: `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}` });
    }),
  );
}

interface Violation {
  id: string;
  impact: string | null;
  help: string;
  nodes: { target: string[] }[];
}

async function prepare(page: Page, path: string): Promise<void> {
  // Content in a closed <details> is not rendered, so axe cannot test it.
  await page.evaluate(`document.querySelectorAll("details").forEach((d) => { d.open = true; }), true`);
  if (path === "/search/") {
    await page.evaluate(`new Promise((ok) => { const t = setInterval(() => { if (document.querySelector("pagefind-input input")) { clearInterval(t); ok(true); } }, 50); })`);
    await page.evaluate(`document.querySelector("pagefind-input input").focus(), true`);
    await page.send("Input.insertText", { text: SEARCH_QUERY });
    await page.evaluate(`new Promise((ok) => { const t = setInterval(() => { if (document.querySelector("pagefind-results a")) { clearInterval(t); ok(true); } }, 100); })`);
  }
}

const { server, base } = await serve();
const failures: string[] = [];
try {
  await withPage(async (page) => {
    await page.evaluate(axeSource + "; true").catch(() => undefined);
    for (const scheme of SCHEMES) {
      await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] });
      for (const size of SIZES) {
        await setViewport(page, size);
        for (const path of PAGES) {
          await page.goto(base + path);
          await prepare(page, path);
          await page.evaluate(axeSource + "; true");
          const violations = await page.evaluate<Violation[]>(
            `axe.run(document, { runOnly: { type: "tag", values: ${JSON.stringify(TAGS)} }, resultTypes: ["violations"] }).then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => ({ target: n.target })) })))`,
          );
          for (const v of violations) {
            const where = v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ");
            failures.push(`${path} [${scheme}, ${size}] ${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} element(s): ${where}`);
          }
        }
      }
    }
    // Reflow (WCAG 1.4.10): no sideways scrolling of the page at 320 CSS px.
    await page.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    for (const path of PAGES) {
      await page.goto(base + path);
      const overflow = await page.evaluate<number>("document.documentElement.scrollWidth - window.innerWidth");
      if (overflow > 0) failures.push(`${path} [320px] reflow: the page scrolls sideways by ${overflow}px`);
    }
  });
} finally {
  server.close();
}

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${failures.length} accessibility problem(s)`);
  process.exit(1);
}
console.log(`accessibility: ${PAGES.length} pages × ${SCHEMES.length} colour schemes × ${SIZES.length} sizes, and reflow at 320px: no violations`);
