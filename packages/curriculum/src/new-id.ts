// Prints new unit ids: 10 lowercase hex characters (40 bits) from a
// cryptographically secure random generator, checked against the ids already
// in the curriculum, and never one that YAML would read as a number.
//
// Usage: node packages/curriculum/src/new-id.ts [count]
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { loadCurriculum } from "./load.ts";

export const ID_LENGTH = 10;

export function newId(): string {
  for (;;) {
    const id = randomBytes(ID_LENGTH / 2).toString("hex");
    // YAML reads all-digit ids, and digits around a single "e", as numbers.
    if (typeof parseYaml(id) === "string") return id;
  }
}

if (import.meta.main) {
  const count = Number(process.argv[2] ?? 1);
  const root = resolve(import.meta.dirname, "../../..");
  const taken = new Set(loadCurriculum(root).curriculum.units.map((u) => u.meta.id));
  for (let i = 0; i < count; ) {
    const id = newId();
    if (taken.has(id)) continue;
    taken.add(id);
    console.log(id);
    i++;
  }
}
