// The contract every curriculum file must meet. Website, editions and agent
// all read the curriculum through these schemas, so a file that passes here
// means the same thing everywhere.
import { z } from "zod";
import { ID_LENGTH, ID_PATTERN } from "./ids.ts";

const kebab = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase-kebab-case");

/**
 * Permanent unit identifier: 10 lowercase hex characters from a secure random
 * generator (`pnpm new-id`). Independent of file path, title, slug, locale and
 * format, and implies no order.
 */
export const UnitId = z
  .string({ error: "unit ids are text; generate one with pnpm new-id (YAML reads some digit-only values as numbers)" })
  .regex(ID_PATTERN, `unit ids are ${ID_LENGTH} lowercase hex characters; generate one with pnpm new-id`);

export const Locale = z.string().regex(/^[a-z]{2,3}(?:-[A-Z]{2})?$/, "use a BCP 47 tag such as en or id");

export const ReviewStatus = z.enum([
  /** Not yet examined for sources or doctrine. */
  "unreviewed-draft",
  /** Under source and doctrinal scrutiny. */
  "in-review",
  /** Editorially reviewed. This is not ecclesiastical approval. */
  "editorially-reviewed",
]);

export type ReviewStatusName = z.infer<typeof ReviewStatus>;

export const Audience = z.enum(["parent", "child", "adolescent", "young-adult", "grandparent"]);
export type AudienceName = z.infer<typeof Audience>;

/**
 * legacy-v0.1: material carried over from the v0.1 child-facing curriculum,
 * awaiting rework into parent-first units. unit-v1: meets the parent-first
 * unit contract (issue #1, section 2).
 */
export const Contract = z.enum(["legacy-v0.1", "unit-v1"]);

export const Licence = z.enum(["CC-BY-NC-4.0"]);

const LegacyPath = z.string().regex(/^\/(?:[a-z0-9-]+\/)*$/, "legacy paths start and end with /");

export const ReviewEvent = z
  .object({
    date: z.iso.date(),
    status: ReviewStatus,
    by: z.string().min(1),
    note: z.string().optional(),
  })
  .strict();

export const UnitMeta = z
  .object({
    id: UnitId,
    /** Readable URL segment (/units/<slug>/). A renamed unit keeps its old slugs in previous_slugs; its permanent link is /u/<id>/. */
    slug: kebab,
    /** Slugs this unit was published under before; each is redirected to the current one. */
    previous_slugs: z.array(kebab).default([]),
    title: z.string().min(1),
    summary: z.string().min(1).optional(),
    locale: Locale,
    audience: z.array(Audience).min(1),
    contract: Contract,
    stages: z.array(kebab).min(1),
    domains: z.array(kebab).default([]),
    prerequisites: z.array(UnitId).default([]),
    related: z.array(UnitId).default([]),
    /** What the parent is able to do after this unit. */
    capabilities: z.array(z.string().min(1)).default([]),
    /** Ids of records in curriculum/sources/, in the order the unit lists them. */
    sources: z.array(kebab).default([]),
    /** Ids of records in curriculum/authors/. The unit's argument and first person are theirs. */
    authors: z.array(kebab).default([]),
    /** "synthetic": the unit's stories use illustrative names and details around situations the author supplied. */
    illustrations: z.enum(["synthetic"]).optional(),
    review: z
      .object({
        status: ReviewStatus,
        notes: z.string().optional(),
        history: z.array(ReviewEvent).default([]),
      })
      .strict(),
    license: Licence,
    legacy: z
      .object({ label: z.string().min(1), paths: z.array(LegacyPath).default([]) })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((u, ctx) => {
    if (u.contract !== "unit-v1") return;
    const need = (ok: boolean, path: string, message: string) => {
      if (!ok) ctx.addIssue({ code: "custom", path: [path], message });
    };
    need(u.audience.includes("parent"), "audience", "unit-v1 units are written for parents");
    need(Boolean(u.summary), "summary", "unit-v1 units need a summary");
    need(u.domains.length > 0, "domains", "unit-v1 units need at least one domain");
    need(u.capabilities.length > 0, "capabilities", "unit-v1 units name the parental capabilities they build");
    need(u.sources.length > 0, "sources", "unit-v1 units cite at least one source record");
    need(u.authors.length > 0, "authors", "unit-v1 units name their author");
  });
export type UnitMeta = z.infer<typeof UnitMeta>;

export const PageMeta = z
  .object({
    slug: kebab,
    title: z.string().min(1),
    locale: Locale,
    license: Licence,
    legacy: z.object({ paths: z.array(LegacyPath).default([]) }).strict().optional(),
  })
  .strict();
export type PageMeta = z.infer<typeof PageMeta>;

/**
 * Where a source sits in the order of authority. Keeps Scripture and
 * magisterial teaching distinct from argument, evidence and our own synthesis.
 */
export const Authority = z.enum([
  "scripture",
  "magisterium",
  "church-father-or-doctor",
  "theology",
  "philosophy",
  "empirical-research",
  "professional-guidance",
  "other",
]);

/** How a source's text may be used. Paraphrase is the default; quotation needs terms that allow it. */
export const SourceUsage = z.enum([
  /** Public domain or openly licensed: quotation is free. */
  "quote",
  /** Quotation within the rights holder's limits, with its required notice. */
  "with-notice",
  /** Paraphrase and reference only. */
  "paraphrase-only",
]);

/** What the person who checked the source actually read. Claims stay within it. */
export const SourceReading = z.enum(["full-text", "abstract", "secondary"]);

export const SourceRecord = z
  .object({
    id: kebab,
    /** The work's title, as the rights holder gives it. */
    title: z.string().min(1),
    /** How citations name it in running text, in Markdown, such as "*Amoris Laetitia*" or "Shen et al. 2022". */
    short: z.string().min(1),
    /** A standard abbreviation used after the text introduces it, such as AL or CCC. */
    abbrev: z.string().regex(/^[A-Za-z]{2,6}$/).optional(),
    authority: Authority,
    /** e.g. apostolic exhortation, encyclical, peer-reviewed meta-analysis. */
    document_type: z.string().optional(),
    author: z.string().optional(),
    /** ISO date or year of publication. */
    date: z.string().regex(/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/, "use YYYY, YYYY-MM or YYYY-MM-DD").optional(),
    publisher: z.string().optional(),
    /** Journal or collection, for articles and chapters. */
    container: z.string().optional(),
    volume: z.string().optional(),
    issue: z.string().optional(),
    pages: z.string().optional(),
    doi: z.string().regex(/^10\.\d{4,}\//, "a DOI starts with 10.").optional(),
    /** The rights holder's own copy, given only where its terms allow linking. */
    url: z.url().optional(),
    usage: SourceUsage,
    /** The notice a with-notice source requires wherever it is quoted. */
    notice: z.string().optional(),
    read: SourceReading,
    notes: z.string().optional(),
  })
  .strict()
  .superRefine((s, ctx) => {
    if (s.usage === "with-notice" && !s.notice) ctx.addIssue({ code: "custom", path: ["notice"], message: "a with-notice source needs its notice" });
  });
export type SourceRecord = z.infer<typeof SourceRecord>;

/** A person whose argument and voice a unit carries. */
export const AuthorRecord = z
  .object({
    id: kebab,
    /** As shown in a byline. */
    name: z.string().min(1),
    /** As shown in a citation, such as "Haryanto, C. Y.". */
    citation_name: z.string().min(1),
    url: z.url().optional(),
  })
  .strict();
export type AuthorRecord = z.infer<typeof AuthorRecord>;

export const Stage = z
  .object({
    id: kebab,
    label: z.string().min(1),
    ages: z.string().min(1),
    focus: z.string().min(1),
    outline: z.array(z.string().min(1)).default([]),
  })
  .strict();
export type Stage = z.infer<typeof Stage>;

export const Domain = z.object({ id: kebab, label: z.string().min(1) }).strict();
export type Domain = z.infer<typeof Domain>;

export const Spine = z.object({ stages: z.array(Stage).min(1), domains: z.array(Domain).min(1) }).strict();
export type Spine = z.infer<typeof Spine>;

export const Edition = z
  .object({
    id: kebab,
    title: z.string().min(1),
    locale: Locale,
    sections: z.array(z.object({ title: z.string().min(1), units: z.array(UnitId).min(1) }).strict()).min(1),
  })
  .strict();
export type Edition = z.infer<typeof Edition>;
