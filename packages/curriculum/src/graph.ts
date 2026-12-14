// Read-only views over a validated curriculum, for navigation and retrieval.
import type { Curriculum, Doc } from "./load.ts";
import type { UnitMeta, Stage } from "./schema.ts";

export type Unit = Doc<UnitMeta>;

export class CurriculumIndex {
  readonly curriculum: Curriculum;
  readonly locale: string;
  readonly units: Unit[];
  private readonly byId = new Map<string, Unit>();

  constructor(curriculum: Curriculum, locale: string) {
    this.curriculum = curriculum;
    this.locale = locale;
    this.units = curriculum.units.filter((u) => u.meta.locale === locale);
    for (const u of this.units) this.byId.set(u.meta.id, u);
  }

  get stages(): Stage[] {
    return this.curriculum.spine.stages;
  }

  get domains() {
    return this.curriculum.spine.domains;
  }

  unit(id: string): Unit | undefined {
    return this.byId.get(id);
  }

  /** Units in spine order: by earliest stage, then by id. */
  ordered(units: Unit[] = this.units): Unit[] {
    const rank = new Map(this.stages.map((s, i) => [s.id, i]));
    // A stage missing from the spine sorts last rather than producing NaN.
    const first = (u: Unit) => Math.min(...u.meta.stages.map((s) => rank.get(s) ?? rank.size));
    return [...units].sort((a, b) => first(a) - first(b) || a.meta.id.localeCompare(b.meta.id));
  }

  inStage(stageId: string): Unit[] {
    return this.ordered(this.units.filter((u) => u.meta.stages.includes(stageId)));
  }

  inDomain(domainId: string): Unit[] {
    return this.ordered(this.units.filter((u) => u.meta.domains.includes(domainId)));
  }

  /** Every unit the given unit depends on, nearest first. */
  prerequisiteClosure(id: string): Unit[] {
    const out: Unit[] = [];
    const seen = new Set([id]);
    const queue = [...(this.unit(id)?.meta.prerequisites ?? [])];
    while (queue.length) {
      const next = queue.shift()!;
      if (seen.has(next)) continue;
      seen.add(next);
      const u = this.unit(next);
      if (!u) continue;
      out.push(u);
      queue.push(...u.meta.prerequisites);
    }
    return out;
  }

  /** Units that list the given unit as a prerequisite. */
  dependents(id: string): Unit[] {
    return this.ordered(this.units.filter((u) => u.meta.prerequisites.includes(id)));
  }

  /** Related units, in both directions. */
  related(id: string): Unit[] {
    const own = new Set(this.unit(id)?.meta.related ?? []);
    for (const u of this.units) if (u.meta.related.includes(id)) own.add(u.meta.id);
    return this.ordered([...own].flatMap((r) => this.unit(r) ?? []));
  }
}
