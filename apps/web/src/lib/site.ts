// Build-time data for every page. The site reads the curriculum only through
// @domsem/curriculum, the same path editions and the agent use; this module
// adds only what is specific to the website build.
import { readFileSync } from "node:fs";
import {
  CurriculumIndex,
  PUBLICATION,
  findRepoRoot,
  lastChanged,
  authorsById,
  formatSource,
  imagePath,
  svgForPage,
  loadValidCurriculum,
  prepareBody,
  releaseVersion,
  renderMarkdown,
  revision,
  sourcesById,
  routes,
  type Rendered,
  type Unit,
} from "@domsem/curriculum";

export { PUBLICATION as SITE, routes };

/** Repository root, found from the working directory: Vite bundles this module, so its own path is not reliable. */
export const ROOT = findRepoRoot();

export const curriculum = loadValidCurriculum(ROOT);
export const index = new CurriculumIndex(curriculum, PUBLICATION.locale);

/** The source and release this build was made from. */
export const REVISION = {
  version: releaseVersion(ROOT),
  ...revision(ROOT),
  builtAt: new Date().toISOString(),
};

const unitHref = (id: string): string | undefined => {
  const u = index.unit(id);
  return u ? routes.unit(u.meta.slug) : undefined;
};

export const sourceById = sourcesById(curriculum);
export const authorById = authorsById(curriculum);

const rendered = new Map<string, Rendered>();
/** A body as HTML, with its citations and stories resolved. Citation notes are headed "Notes"; a legacy unit's own footnotes, "References". */
export function render(file: string, body: string, footnoteLabel = "References"): Rendered {
  let r = rendered.get(file);
  if (!r) {
    const inlineImage = (src: string, alt: string) => svgForPage(readFileSync(imagePath(ROOT, file, src), "utf8"), alt);
    r = renderMarkdown(prepareBody(body, sourceById).markdown, { unitHref, footnoteLabel, inlineImage });
    rendered.set(file, r);
  }
  return r;
}

/** A source's entry for a unit's list of sources, as HTML. */
export function sourceEntry(id: string): string {
  const html = renderMarkdown(formatSource(sourceById.get(id)!), { unitHref }).html;
  return html.replace(/^<p>|<\/p>\s*$/g, "");
}

/** When a file last changed: full ISO 8601 timestamp, for machines. */
export const changedAt = (file: string) => lastChanged(ROOT, file);
/** When a file last changed: calendar date, for readers. */
export const changedOn = (file: string) => changedAt(file)?.slice(0, 10);

export const links = {
  source: (file: string) => `${PUBLICATION.repo}/blob/main/${file}`,
  history: (file: string) => `${PUBLICATION.repo}/commits/main/${file}`,
  edit: (file: string) => `${PUBLICATION.repo}/edit/main/${file}`,
  // Opens the "Report a problem with a unit" issue form, with the unit filled in.
  report: (u: Unit) =>
    `${PUBLICATION.repo}/issues/new?${new URLSearchParams({
      template: "unit-problem.yml",
      title: `[${u.meta.id}] ${u.meta.title}: `,
      unit: `${u.meta.title}: ${new URL(routes.permalink(u.meta.id), PUBLICATION.origin).href}`,
    })}`,
};

/** A plain-text summary of at most `max` characters, cut at a word boundary. */
export function excerpt(text: string, max = 155): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "") + "…";
}
