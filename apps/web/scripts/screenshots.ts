// Renders pages at mobile, tablet and desktop sizes and saves screenshots, so
// a layout change can be looked at on every form factor.
//
// Needs a Chromium-based browser (see browser.ts) and a running site, such as
// `pnpm --filter @domsem/web preview`.
//
// Usage: node apps/web/scripts/screenshots.ts [--base URL] [--out DIR] [--first-screen] [path ...]
//   --base          site to render (default http://127.0.0.1:8787)
//   --out           output directory (default ./screenshots)
//   --first-screen  capture only what a reader sees on opening the page
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { VIEWPORTS, setViewport, withPage, type ViewportName } from "./browser.ts";

const MAX_HEIGHT = 6000;
const DEFAULT_PATHS = ["/", "/stages/early-primary/", "/units/who-made-me/", "/search/"];

const args = process.argv.slice(2);
const option = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args.splice(i, 2)[1]!;
};
const base = option("--base", "http://127.0.0.1:8787");
const out = resolve(option("--out", "screenshots"));
const firstScreen = args.includes("--first-screen");
if (firstScreen) args.splice(args.indexOf("--first-screen"), 1);
const paths = args.length ? args : DEFAULT_PATHS;

mkdirSync(out, { recursive: true });
await withPage(async (page) => {
  for (const name of Object.keys(VIEWPORTS) as ViewportName[]) {
    await setViewport(page, name);
    for (const path of paths) {
      await page.goto(new URL(path, base).href);
      const full = await page.evaluate<number>("document.documentElement.scrollHeight");
      const height = firstScreen ? VIEWPORTS[name].height : Math.min(full, MAX_HEIGHT);
      const shot = await page.send<{ data: string }>("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: VIEWPORTS[name].width, height, scale: 1 },
      });
      const file = join(out, `${path.replace(/^\/|\/$/g, "").replaceAll("/", "_") || "home"}.${name}.png`);
      writeFileSync(file, Buffer.from(shot.data, "base64"));
      console.log(`${name.padEnd(8)} ${path} -> ${file}`);
    }
  }
});
