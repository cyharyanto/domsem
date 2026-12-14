// A minimal driver for a headless Chromium-based browser over the DevTools
// protocol, shared by the screenshot and accessibility scripts.
//
// Finds the browser from CHROME or the PATH, runs it with a private temporary
// profile and an OS-assigned port, and always shuts it down.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Chrome first: on some systems "chromium" is only a stub for a snap package.
const CANDIDATES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];

export function findBrowser(): string {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of CANDIDATES) {
    try {
      const path = execFileSync(process.platform === "win32" ? "where" : "which", [name], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      if (path) return path.split("\n")[0]!;
    } catch {
      // not installed under this name; try the next
    }
  }
  throw new Error(`no Chromium-based browser found (tried ${CANDIDATES.join(", ")}); set CHROME to its path`);
}

interface Message {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { message: string };
}

export class Page {
  private next = 0;
  private readonly pending = new Map<number, (m: Message) => void>();
  private readonly listeners = new Map<string, ((params: Record<string, unknown>) => void)[]>();
  private readonly ws: WebSocket;

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener("message", (event) => {
      const m = JSON.parse(String(event.data)) as Message;
      if (m.id !== undefined) {
        this.pending.get(m.id)?.(m);
        this.pending.delete(m.id);
      } else if (m.method) {
        for (const fn of this.listeners.get(m.method) ?? []) fn(m.params ?? {});
      }
    });
  }

  send<T = Record<string, unknown>>(method: string, params: object = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++this.next;
      this.pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve((m.result ?? {}) as T)));
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method: string, fn: (params: Record<string, unknown>) => void): void {
    this.listeners.set(method, [...(this.listeners.get(method) ?? []), fn]);
  }

  private once(method: string): Promise<void> {
    return new Promise((resolve) => {
      const fns = this.listeners.get(method) ?? [];
      const fn = () => {
        this.listeners.set(method, (this.listeners.get(method) ?? []).filter((f) => f !== fn));
        resolve();
      };
      this.listeners.set(method, [...fns, fn]);
    });
  }

  /** Navigates and waits for the load event and for web fonts. */
  async goto(url: string): Promise<void> {
    const loaded = this.once("Page.loadEventFired");
    await this.send("Page.navigate", { url });
    await loaded;
    await this.evaluate("document.fonts.ready.then(() => true)");
  }

  /** Evaluates an expression in the page and returns its value. */
  async evaluate<T>(expression: string): Promise<T> {
    const r = await this.send<{ result: { value: T }; exceptionDetails?: { text: string; exception?: { description?: string } } }>(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
    );
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
}

/** Runs `fn` with a fresh page in a headless browser, then shuts the browser down. */
export async function withPage<T>(fn: (page: Page) => Promise<T>): Promise<T> {
  const profile = mkdtempSync(join(tmpdir(), "domsem-browser-"));
  let chrome: ChildProcess | undefined;
  try {
    const browser = findBrowser();
    chrome = spawn(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    chrome.stderr?.on("data", (chunk: Buffer) => {
      stderr = (stderr + chunk.toString()).slice(-2000);
    });
    const portFile = join(profile, "DevToolsActivePort");
    for (let i = 0; i < 300 && !existsSync(portFile) && chrome.exitCode === null; i++) await new Promise((r) => setTimeout(r, 100));
    if (!existsSync(portFile)) throw new Error(`the browser did not start: ${browser} (exit code ${chrome.exitCode})\n${stderr}`);
    const port = readFileSync(portFile, "utf8").split("\n")[0];
    const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
    const target = targets.find((t) => t.type === "page");
    if (!target) throw new Error("the browser opened no page");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve);
      ws.addEventListener("error", reject);
    });
    const page = new Page(ws);
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    try {
      return await fn(page);
    } finally {
      ws.close();
    }
  } finally {
    chrome?.kill();
    await new Promise((r) => setTimeout(r, 200));
    rmSync(profile, { recursive: true, force: true });
  }
}

export const VIEWPORTS = {
  mobile: { width: 390, height: 844, mobile: true, scale: 2 },
  tablet: { width: 820, height: 1180, mobile: true, scale: 2 },
  desktop: { width: 1280, height: 900, mobile: false, scale: 1 },
} as const;

export type ViewportName = keyof typeof VIEWPORTS;

export async function setViewport(page: Page, name: ViewportName): Promise<void> {
  const v = VIEWPORTS[name];
  await page.send("Emulation.setDeviceMetricsOverride", { width: v.width, height: v.height, deviceScaleFactor: v.scale, mobile: v.mobile });
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: v.mobile });
}
