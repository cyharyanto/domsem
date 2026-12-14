// Builds redirect pages for the old GitHub Pages site
// (https://cyharyanto.github.io/domsem/...), which cannot send HTTP
// redirects. Each old URL gets a page that forwards to its new home and
// names it as canonical, so search engines transfer the old URL.
//
// Usage: node apps/web/scripts/legacy-pages.ts <output dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { redirectRules } from "./redirects.ts";

const ORIGIN = "https://formedparents.org";
const out = resolve(process.argv[2] ?? "dist-legacy");

const page = (to: string) => {
  const url = new URL(to, ORIGIN).href;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved to Formed Parents</title>
<link rel="canonical" href="${url}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${url}">
</head>
<body>
<p>Domestic Seminary is now <a href="${url}">Formed Parents</a>.</p>
</body>
</html>
`;
};

const targets = new Map<string, string>([["/", "/"]]);
for (const r of redirectRules()) if (r.legacy && r.from.endsWith("/")) targets.set(r.from, r.to);

for (const [from, to] of targets) {
  const dir = join(out, from);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), page(to));
}
writeFileSync(join(out, "404.html"), page("/"));
writeFileSync(join(out, ".nojekyll"), "");
console.log(`legacy-pages: wrote ${targets.size} redirect pages to ${out}`);
