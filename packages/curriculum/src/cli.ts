// Usage: node packages/curriculum/src/cli.ts [repository root]
// Exits non-zero if the curriculum has errors.
import { resolve } from "node:path";
import { loadCurriculum } from "./load.ts";
import { validateCurriculum } from "./validate.ts";
import { formatProblems } from "./problems.ts";

const root = resolve(process.argv[2] ?? ".");
const { curriculum, problems } = loadCurriculum(root);
const all = [...problems, ...validateCurriculum(curriculum)];
const errors = all.filter((p) => p.severity === "error").length;

if (all.length) console.log(formatProblems(all));
console.log(
  `${curriculum.units.length} units, ${curriculum.pages.length} pages, ${curriculum.sources.length} sources, ` +
    `${curriculum.editions.length} editions: ${errors} errors, ${all.length - errors} warnings`,
);
process.exit(errors ? 1 : 0);
