// Renders pages at mobile, tablet and desktop sizes and saves full-page
// screenshots, so a layout change can be looked at on every form factor.
//
// Needs a Chromium-based browser (set CHROME to its path, or have `chromium`
// or `google-chrome` on PATH) and a running site, such as `pnpm preview`.
//
// Usage: node apps/web/scripts/screenshots.ts [--base URL] [--out DIR] [--first-screen] [path ...]
//   --first-screen  capture only what a reader sees on opening the page
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, mobile: true, scale: 2 },
  { name: "tablet", width: 820, height: 1180, mobile: true, scale: 2 },
  { name: "desktop", width: 1280, height: 900, mobile: false, scale: 1 },
] as const;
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

function browser(): string {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of ["chromium", "chromium-browser", "google-chrome", "google-chrome-stable"]) {
    try {
      return execFileSync("which", [name], { encoding: "utf8" }).trim();
    } catch {}
  }
  throw new Error("no Chromium-based browser found; set CHROME to its path");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(browser(), ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, "about:blank"], {
  stdio: "ignore",
});

try {
  let targets: { type: string; webSocketDebuggerUrl: string }[] = [];
  for (let i = 0; i < 60 && !targets.length; i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {
      await sleep(250);
    }
  }
  const ws = new WebSocket(targets.find((t) => t.type === "page")!.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map<number, (m: any) => void>();
  ws.addEventListener("message", (ev) => {
    const m = JSON.parse(String(ev.data));
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)!(m);
      pending.delete(m.id);
    }
  });
  const send = (method: string, params: object = {}) =>
    new Promise<any>((r) => {
      const n = ++id;
      pending.set(n, r);
      ws.send(JSON.stringify({ id: n, method, params }));
    });

  mkdirSync(out, { recursive: true });
  await send("Page.enable");
  for (const v of VIEWPORTS) {
    await send("Emulation.setDeviceMetricsOverride", { width: v.width, height: v.height, deviceScaleFactor: v.scale, mobile: v.mobile });
    await send("Emulation.setTouchEmulationEnabled", { enabled: v.mobile });
    for (const path of paths) {
      await send("Page.navigate", { url: new URL(path, base).href });
      await sleep(2000);
      const r = await send("Runtime.evaluate", { expression: "document.documentElement.scrollHeight", returnByValue: true });
      const height = firstScreen ? v.height : Math.min(r.result.result.value as number, MAX_HEIGHT);
      const shot = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: v.width, height, scale: 1 },
      });
      const name = (path.replace(/^\/|\/$/g, "").replaceAll("/", "_") || "home") + `.${v.name}.png`;
      writeFileSync(join(out, name), Buffer.from(shot.result.data, "base64"));
      console.log(`${v.name.padEnd(8)} ${path} -> ${join(out, name)}`);
    }
  }
  ws.close();
} finally {
  chrome.kill();
}
