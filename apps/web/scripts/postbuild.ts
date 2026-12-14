// Writes dist/_redirects and dist/_headers after the Astro build. Cloudflare
// applies both at the edge without running a Worker.
import { writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { PUBLICATION, findRepoRoot, loadValidCurriculum } from "@domsem/curriculum";
import { redirectRules } from "./redirects.ts";
import { headersFile } from "./headers.ts";

const dist = resolve(import.meta.dirname, "../dist");
if (!existsSync(dist)) throw new Error("run astro build first");
const rules = redirectRules(loadValidCurriculum(findRepoRoot(import.meta.dirname)), PUBLICATION.locale);

// A redirect from a URL that is also a built page would shadow the page,
// or loop if it points to itself. Refuse to publish either.
for (const { from, to } of rules) {
  const asPage = from.endsWith("/") ? `${from}index.html` : `${from}/index.html`;
  if (existsSync(resolve(dist, `.${asPage}`)) || existsSync(resolve(dist, `.${from}`))) {
    throw new Error(`redirect ${from} -> ${to} would shadow a page that exists`);
  }
}

writeFileSync(resolve(dist, "_redirects"), rules.map((r) => `${r.from} ${r.to} ${r.status}`).join("\n") + "\n");
console.log(`postbuild: wrote ${rules.length} redirect rules`);

writeFileSync(resolve(dist, "_headers"), headersFile());
console.log("postbuild: wrote _headers");
