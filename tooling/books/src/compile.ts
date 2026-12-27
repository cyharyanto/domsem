// Publication outside the website: editions in reading order, and a
// Markdown file per unit for agents and other readers. Both are generated
// from the canonical units, never edited by hand.
//
// The output is Pandoc-ready (footnotes, headings) so PDF and EPUB can be
// produced from editions without a second source.
import {
  CurriculumIndex,
  PUBLICATION,
  REVIEW_LABEL,
  NOT_APPROVAL,
  UNIT_LINK,
  AUTHORITY_LABEL,
  ILLUSTRATIONS_NOTE,
  authorsById,
  sourcesById,
  absoluteUrl,
  citation,
  formatSource,
  parseMarkdown,
  prepareBody,
  reviewNote,
  routes,
  type Curriculum,
  type Edition,
  type Unit,
} from "@domsem/curriculum";
import { visit } from "unist-util-visit";

/** The release a file is generated for. */
export interface Release {
  version: string;
  /** Commit the files were built from. */
  revision: string;
}

/** A unit's permanent link, absolute. Editions and agent files cite this, not the slug, which may change. */
const permalink = (u: Unit) => absoluteUrl(routes.permalink(u.meta.id));

const year = (date: string | undefined) => (date ?? new Date().toISOString()).slice(0, 4);

/** A unit body with its citations and stories resolved to standard Markdown. */
const prepared = (c: Curriculum, u: Unit) => prepareBody(u.body, sourcesById(c)).markdown;

/** A unit's byline, or nothing for a unit without authors. */
const byline = (c: Curriculum, u: Unit) => u.meta.authors.map((id) => authorsById(c).get(id)?.name ?? id).join(" and ");

export function compileEdition(c: Curriculum, edition: Edition, release: Release): string {
  const index = new CurriculumIndex(c, edition.locale);
  const unitUrl = (id: string) => {
    const u = index.unit(id);
    return u && permalink(u);
  };

  const out: string[] = [
    "---",
    `title: ${JSON.stringify(edition.title)}`,
    `lang: ${edition.locale}`,
    `rights: ${JSON.stringify(`${PUBLICATION.licence.name}. ${PUBLICATION.licence.url}`)}`,
    `version: ${JSON.stringify(release.version)}`,
    `revision: ${JSON.stringify(release.revision)}`,
    "---",
    "",
    `> Generated from the ${PUBLICATION.name} curriculum, version ${release.version} (revision \`${release.revision}\`).`,
    `> Source: ${PUBLICATION.repo}. Licence: ${PUBLICATION.licence.name}.`,
    `> Each unit states its review status. ${NOT_APPROVAL}`,
    "",
  ];

  for (const section of edition.sections) {
    out.push(`# ${section.title}`, "");
    for (const id of section.units) {
      const u = index.unit(id);
      if (!u) throw new Error(`edition ${edition.id}: no ${edition.locale} unit ${id}`);
      out.push(`## ${u.meta.title}`, "");
      if (u.meta.authors.length) out.push(`By ${byline(c, u)}`, "");
      out.push(`*${REVIEW_LABEL[u.meta.review.status]}. Permanent link: ${permalink(u)}*`, "");
      out.push(adaptBody(prepared(c, u), { headingShift: 1, footnotePrefix: u.meta.id, unitUrl, imageBase: absoluteUrl(routes.unit(u.meta.slug)) }).trim(), "");
    }
  }
  return out.join("\n");
}

/**
 * A unit as a self-contained Markdown file: metadata, review status and
 * citation first, so a reader or agent that sees only this file still knows
 * what it is, how reliable it is and how to cite it.
 */
export function unitMarkdown(c: Curriculum, unit: Unit, release: Release & { lastChanged?: string }): string {
  const index = new CurriculumIndex(c, unit.meta.locale);
  const unitUrl = (id: string) => {
    const u = index.unit(id);
    return u && permalink(u);
  };
  const m = unit.meta;
  const authors = m.authors.flatMap((id) => authorsById(c).get(id) ?? []);
  const cite = citation(m, { version: release.version, year: year(release.lastChanged), authors: authors.map((a) => a.citation_name) });
  const sources = m.sources.flatMap((id) => sourcesById(c).get(id) ?? []);
  return [
    "---",
    `title: ${JSON.stringify(m.title)}`,
    `id: ${JSON.stringify(m.id)}`,
    `permalink: ${permalink(unit)}`,
    `url: ${absoluteUrl(routes.unit(m.slug))}`,
    `lang: ${m.locale}`,
    ...(authors.length ? [`authors: ${JSON.stringify(authors.map((a) => a.name))}`] : []),
    `review_status: ${m.review.status}`,
    `version: ${JSON.stringify(release.version)}`,
    ...(release.lastChanged ? [`last_changed: ${release.lastChanged}`] : []),
    `licence: ${JSON.stringify(`${PUBLICATION.licence.name} ${PUBLICATION.licence.url}`)}`,
    "---",
    "",
    `# ${m.title}`,
    "",
    ...(authors.length ? [`By ${byline(c, unit)}`, ""] : []),
    `> **${REVIEW_LABEL[m.review.status]}.** ${reviewNote(m)}`,
    `>`,
    `> Cite as: ${cite}`,
    "",
    adaptBody(prepared(c, unit), { headingShift: 0, unitUrl, imageBase: absoluteUrl(routes.unit(m.slug)) }).trim(),
    "",
    ...(sources.length
      ? ["## Sources", "", ...sources.map((s) => `- ${formatSource(s)} (${AUTHORITY_LABEL[s.authority]})`), ""]
      : []),
    ...(m.illustrations === "synthetic" ? [`*${ILLUSTRATIONS_NOTE}*`, ""] : []),
  ].join("\n");
}

export interface AdaptOptions {
  /** Levels to push every heading down, so the body nests under a new title. */
  headingShift: number;
  /** Prefix for footnote labels, so footnotes from several units cannot collide. */
  footnotePrefix?: string;
  /** Absolute URL for a unit id, used to resolve `unit:` links. */
  unitUrl: (id: string) => string | undefined;
  /** Absolute URL of the unit's page, against which its diagrams resolve. */
  imageBase?: string;
}

/**
 * Rewrites a unit body for use outside the website. Edits are located on the
 * parsed Markdown and applied to the source text, so code, quotations and
 * everything else stay exactly as written.
 */
export function adaptBody(body: string, opts: AdaptOptions): string {
  const edits: { start: number; end: number; text: string }[] = [];
  const at = (node: { position?: { start: { offset?: number }; end: { offset?: number } } }) => ({
    start: node.position!.start.offset!,
    end: node.position!.end.offset!,
  });

  visit(parseMarkdown(body), (node) => {
    switch (node.type) {
      case "heading": {
        if (!opts.headingShift) return;
        const { start, end } = at(node);
        const marks = /^#{1,6}/.exec(body.slice(start, end));
        if (!marks) throw new Error(`only ATX (#) headings are supported: ${body.slice(start, end)}`);
        const depth = node.depth + opts.headingShift;
        if (depth > 6) throw new Error(`heading would nest deeper than level 6: ${body.slice(start, end)}`);
        edits.push({ start, end: start + marks[0].length, text: "#".repeat(depth) });
        return;
      }
      case "footnoteReference":
      case "footnoteDefinition": {
        if (!opts.footnotePrefix) return;
        const { start, end } = at(node);
        const label = /^\[\^[^\]]+\]/.exec(body.slice(start, end))!;
        edits.push({ start, end: start + label[0].length, text: `[^${opts.footnotePrefix}-${node.label}]` });
        return;
      }
      case "image": {
        if (!opts.imageBase || /^[a-z]+:/.test(node.url)) return;
        const { start, end } = at(node);
        const source = body.slice(start, end);
        const offset = source.lastIndexOf(node.url);
        edits.push({ start: start + offset, end: start + offset + node.url.length, text: new URL(node.url, opts.imageBase).href });
        return;
      }
      case "link":
      case "definition": {
        const m = UNIT_LINK.exec(node.url);
        if (!m) return;
        const href = opts.unitUrl(m[1]!);
        if (!href) throw new Error(`unresolved unit link ${node.url}`);
        const { start, end } = at(node);
        const source = body.slice(start, end);
        // The destination follows the link text, so search from the end.
        const offset = node.type === "link" ? source.lastIndexOf(node.url) : source.indexOf(node.url);
        edits.push({ start: start + offset, end: start + offset + node.url.length, text: href + (m[2] ?? "") });
        return;
      }
    }
  });

  let out = body;
  for (const e of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}
