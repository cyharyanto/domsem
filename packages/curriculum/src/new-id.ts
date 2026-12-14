// Prints new unit ids from a cryptographically secure random generator,
// skipping ids already in the curriculum and values YAML would read as numbers.
//
// Usage: node packages/curriculum/src/new-id.ts [count]
import { randomBytes } from "node:crypto";
import { parse as parseYaml } from "yaml";
import { ID_LENGTH } from "./ids.ts";
import { loadCurriculum } from "./load.ts";
import { findRepoRoot } from "./repo.ts";

/** A fresh id, unique against `taken`. */
export function newId(taken: ReadonlySet<string> = new Set()): string {
  for (;;) {
    const id = randomBytes(ID_LENGTH / 2).toString("hex");
    // YAML reads all-digit ids, and digits around a single "e", as numbers.
    if (typeof parseYaml(id) === "string" && !taken.has(id)) return id;
  }
}

if (import.meta.main) {
  const count = Number(process.argv[2] ?? 1);
  if (!Number.isInteger(count) || count < 1) throw new Error("usage: pnpm new-id [count]");
  const taken = new Set(loadCurriculum(findRepoRoot(import.meta.dirname)).curriculum.units.map((u) => u.meta.id));
  for (let i = 0; i < count; i++) {
    const id = newId(taken);
    taken.add(id);
    console.log(id);
  }
}
