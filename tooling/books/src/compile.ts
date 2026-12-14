// Compiles an edition into a single Markdown document, in the edition's
// reading order. This replaces the hand-maintained monolith: editions are
// generated from the canonical units, never edited directly.
//
// The output is Pandoc-ready (footnotes, headings) so PDF and EPUB can be
// produced from it without a second source.
import { CurriculumIndex, type Curriculum, type Edition } from "@domsem/curriculum";

export interface CompileOptions {
  /** Public site origin, used to make unit links absolute. */
  siteUrl: string;
  /** Source revision the edition was built from. */
  revision: string;
}

const REVIEW_NOTICE: Record<string, string> = {
  "unreviewed-draft": "Unreviewed draft",
  "in-review": "In review",
  "editorially-reviewed": "Editorially reviewed (not ecclesiastical approval)",
};

export function unitPath(slug: string): string {
  return `/units/${slug}/`;
}

export function compileEdition(c: Curriculum, edition: Edition, opts: CompileOptions): string {
  const index = new CurriculumIndex(c, edition.locale);
  const href = (id: string) => {
    const u = index.unit(id);
    if (!u) throw new Error(`edition ${edition.id}: no unit ${id}`);
    return new URL(unitPath(u.meta.slug), opts.siteUrl).href;
  };

  const out: string[] = [
    "---",
    `title: ${JSON.stringify(edition.title)}`,
    `lang: ${edition.locale}`,
    `rights: "CC BY-NC 4.0. https://creativecommons.org/licenses/by-nc/4.0/"`,
    `revision: ${JSON.stringify(opts.revision)}`,
    "---",
    "",
    `> Generated from the Formed Parents curriculum at revision \`${opts.revision}\`.`,
    `> Source: https://github.com/cyharyanto/domsem. Licence: CC BY-NC 4.0.`,
    "> Each unit states its review status. Editorial review is not ecclesiastical approval.",
    "",
  ];

  for (const section of edition.sections) {
    out.push(`# ${section.title}`, "");
    for (const id of section.units) {
      const u = index.unit(id);
      if (!u) throw new Error(`edition ${edition.id}: no unit ${id}`);
      out.push(`## ${u.meta.title}`, "");
      out.push(`*${REVIEW_NOTICE[u.meta.review.status]}. Online: ${href(id)}*`, "");
      out.push(adaptBody(u.meta.id, u.body, href).trim(), "");
    }
  }
  return out.join("\n");
}

/**
 * Nests a unit body one level below its unit heading, namespaces its
 * footnotes so they cannot collide across units, and makes unit links
 * absolute.
 */
export function adaptBody(id: string, body: string, href: (id: string) => string): string {
  let inFence = false;
  return body
    .split("\n")
    .map((line) => {
      if (/^(```|~~~)/.test(line)) inFence = !inFence;
      if (inFence) return line;
      return line
        .replace(/^(#{2,5}) /, "#$1 ")
        .replace(/\[\^([^\]\s]+)\]/g, `[^${id}-$1]`)
        .replace(/\]\(unit:([0-9a-f]{10})(#[\w-]+)?\)/g, (_, target: string, hash = "") => `](${href(target)}${hash})`);
    })
    .join("\n");
}
