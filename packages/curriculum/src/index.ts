export * from "./schema.ts";
export * from "./load.ts";
export * from "./problems.ts";
export * from "./markdown.ts";
export * from "./validate.ts";
export * from "./graph.ts";

import { loadCurriculum, type Curriculum } from "./load.ts";
import { validateCurriculum } from "./validate.ts";
import { formatProblems } from "./problems.ts";

/** Load and validate, throwing if anything is in error. For build tooling. */
export function loadValidCurriculum(root: string): Curriculum {
  const { curriculum, problems } = loadCurriculum(root);
  const all = [...problems, ...(problems.some((p) => p.severity === "error") ? [] : validateCurriculum(curriculum))];
  if (all.some((p) => p.severity === "error")) {
    throw new Error(`curriculum is invalid:\n${formatProblems(all)}`);
  }
  return curriculum;
}
