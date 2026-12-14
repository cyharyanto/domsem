// Usage: node tooling/books/src/cli.ts <edition-id> <output.md>
// Writes the compiled edition as a single Markdown file.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { findRepoRoot, loadValidCurriculum, releaseVersion, revision } from "@domsem/curriculum";
import { compileEdition } from "./compile.ts";

const [editionId, outFile] = process.argv.slice(2);
if (!editionId || !outFile) {
  console.error("usage: pnpm edition <edition-id> <output.md>   (for example: pnpm edition complete-en out.md)");
  process.exit(2);
}

const root = findRepoRoot(import.meta.dirname);
const curriculum = loadValidCurriculum(root);
const edition = curriculum.editions.find((e) => e.id === editionId);
if (!edition) {
  console.error(`no edition ${editionId}; available: ${curriculum.editions.map((e) => e.id).join(", ")}`);
  process.exit(2);
}

const out = resolve(outFile);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, compileEdition(curriculum, edition, { version: releaseVersion(root), revision: revision(root).commit.slice(0, 12) }));
console.log(`wrote ${out}`);
