// Builds forwarding pages for the old GitHub Pages site
// (https://cyharyanto.github.io/domsem/...), which cannot send HTTP
// redirects. Each old URL gets a page that forwards instantly to its new home
// and names it as canonical; search engines treat an instant refresh as a
// permanent redirect.
//
// Usage: node apps/web/scripts/legacy-pages.ts <output dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { PUBLICATION, absoluteUrl, findRepoRoot, loadValidCurriculum } from "@domsem/curriculum";
import { redirectRules, type Rule } from "./redirects.ts";

function forwardingPage(to: string): string {
  const url = absoluteUrl(to);
  return `<!doctype html>
<html lang="${PUBLICATION.locale}">
<head>
<meta charset="utf-8">
<title>Moved to ${PUBLICATION.name}</title>
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${url}">
</head>
<body>
<p>${PUBLICATION.project} is now <a href="${url}">${PUBLICATION.name}</a>.</p>
</body>
</html>
`;
}

/** Files of the forwarding site, by path relative to its root. */
export function legacyPages(rules: Rule[]): Map<string, string> {
  const files = new Map<string, string>([["index.html", forwardingPage("/")]]);
  for (const r of rules) if (r.legacy && r.from.endsWith("/")) files.set(`${r.from.slice(1)}index.html`, forwardingPage(r.to));
  // Any other old URL lands on the home page.
  files.set("404.html", forwardingPage("/"));
  files.set(".nojekyll", "");
  return files;
}

if (import.meta.main) {
  const out = resolve(process.argv[2] ?? "dist-legacy");
  const rules = redirectRules(loadValidCurriculum(findRepoRoot(import.meta.dirname)), PUBLICATION.locale);
  const files = legacyPages(rules);
  for (const [path, content] of files) {
    mkdirSync(join(out, path, ".."), { recursive: true });
    writeFileSync(join(out, path), content);
  }
  console.log(`legacy-pages: wrote ${files.size} files to ${out}`);
}
