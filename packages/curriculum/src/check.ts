// The one load-then-validate pipeline, used by the CLI and by build tooling.
import { loadCurriculum, type Curriculum } from "./load.ts";
import { validateCurriculum } from "./validate.ts";
import { formatProblems, type Problem } from "./problems.ts";

export function checkCurriculum(root: string): { curriculum: Curriculum; problems: Problem[] } {
  const { curriculum, problems } = loadCurriculum(root);
  // Cross-file checks on a partly loaded curriculum would only report cascades.
  if (problems.some((p) => p.severity === "error")) return { curriculum, problems };
  return { curriculum, problems: [...problems, ...validateCurriculum(curriculum)] };
}

/** Load and validate, throwing if anything is in error. For build tooling. */
export function loadValidCurriculum(root: string): Curriculum {
  const { curriculum, problems } = checkCurriculum(root);
  if (problems.some((p) => p.severity === "error")) throw new Error(`curriculum is invalid:\n${formatProblems(problems)}`);
  return curriculum;
}
