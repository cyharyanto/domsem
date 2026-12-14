// Usage: node packages/curriculum/src/cli.ts [repository root]
// Reports every problem in the curriculum; exits non-zero if any is an error.
import { resolve } from "node:path";
import { checkCurriculum } from "./check.ts";
import { formatProblems } from "./problems.ts";
import { findRepoRoot } from "./repo.ts";

const root = process.argv[2] ? resolve(process.argv[2]) : findRepoRoot();
const { curriculum, problems } = checkCurriculum(root);
const errors = problems.filter((p) => p.severity === "error").length;

if (problems.length) console.log(formatProblems(problems));
console.log(
  `${curriculum.units.length} units, ${curriculum.pages.length} pages, ${curriculum.sources.length} sources, ` +
    `${curriculum.editions.length} editions: ${errors} errors, ${problems.length - errors} warnings`,
);
process.exit(errors ? 1 : 0);
