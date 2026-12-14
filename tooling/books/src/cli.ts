// Usage: node tooling/books/src/cli.ts <edition-id> <output.md>
// Writes the compiled edition as a single Markdown file.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadValidCurriculum } from "@domsem/curriculum";
import { compileEdition } from "./compile.ts";

const [editionId = "complete-en", outFile = "dist/edition.md"] = process.argv.slice(2);
const root = resolve(import.meta.dirname, "../../..");
const curriculum = loadValidCurriculum(root);
const edition = curriculum.editions.find((e) => e.id === editionId);
if (!edition) throw new Error(`no edition ${editionId}`);

const revision = execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
writeFileSync(outFile, compileEdition(curriculum, edition, { siteUrl: "https://formedparents.org", revision }));
console.log(`wrote ${outFile}`);
