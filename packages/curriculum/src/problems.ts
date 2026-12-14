export interface Problem {
  severity: "error" | "warning";
  file: string;
  message: string;
}

export function formatProblems(problems: Problem[]): string {
  return problems.map((p) => `${p.severity === "error" ? "ERROR" : "warn "}  ${p.file}: ${p.message}`).join("\n");
}
