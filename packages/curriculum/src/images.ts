// Diagrams in curriculum Markdown.
//
// A diagram is an SVG file beside the unit, referenced as a Markdown image:
//
//   ![A cycle in which temporary help becomes a takeover](diagrams/takeover-cycle.svg)
//
// The website places the SVG in the page, so it takes the site's font and
// colours (light and dark) and its labels stay real text. The Markdown copies
// link to the file, which carries its own light and dark colours.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

/** A Markdown image: alt text and source. */
const IMAGE = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
/** Where diagrams live: a diagrams/ folder beside the unit, holding .svg files. */
export const DIAGRAM_SRC = /^diagrams\/[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/;

export interface ImageRef {
  alt: string;
  src: string;
}

/** Every image a Markdown body references. */
export function bodyImages(body: string): ImageRef[] {
  return [...body.matchAll(IMAGE)].map((m) => ({ alt: m[1]!.trim(), src: m[2]! }));
}

/** The file on disk for an image referenced from a curriculum file. */
export function imagePath(root: string, docFile: string, src: string): string {
  return normalize(join(root, dirname(docFile), src));
}

/** What is wrong with an SVG diagram, as plain messages. */
export function checkSvg(svg: string): string[] {
  const problems: string[] = [];
  if (!/^\s*<svg[\s>]/.test(svg)) problems.push("starts with something other than <svg>");
  if (!/\bviewBox="/.test(svg)) problems.push("needs a viewBox so it scales to the screen");
  if (/<script\b/i.test(svg)) problems.push("contains a script");
  if (/\son[a-z]+\s*=/i.test(svg)) problems.push("contains an event handler");
  if (/<foreignObject\b/i.test(svg)) problems.push("contains foreignObject");
  if (/\b(?:xlink:)?href\s*=\s*"(?!#)/i.test(svg)) problems.push("refers to something outside itself");
  if (/\bstyle\s*=/.test(svg)) problems.push("uses a style attribute; use classes, which the site styles");
  if (!/prefers-color-scheme:\s*dark/.test(svg)) problems.push("needs dark-mode colours for when it is opened on its own");
  if (!/<title>[^<]+<\/title>/.test(svg)) problems.push("needs a <title>");
  return problems;
}

/** Problems with every image a body references. */
export function checkImages(root: string, docFile: string, body: string): string[] {
  const problems: string[] = [];
  for (const { alt, src } of bodyImages(body)) {
    if (!DIAGRAM_SRC.test(src)) {
      problems.push(`image ${src}: diagrams are SVG files under diagrams/ beside the unit`);
      continue;
    }
    if (!alt) problems.push(`image ${src} needs alt text that says what it shows`);
    const file = imagePath(root, docFile, src);
    if (!existsSync(file)) {
      problems.push(`image ${src} does not exist`);
      continue;
    }
    for (const p of checkSvg(readFileSync(file, "utf8"))) problems.push(`image ${src} ${p}`);
  }
  return problems;
}

/**
 * An SVG prepared for placing in a page: its own stylesheet removed (the
 * site's styles take over, and the page's security policy allows no inline
 * styles), and named for assistive technology by its alt text.
 */
export function svgForPage(svg: string, alt: string): string {
  const escaped = alt.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return svg
    .replace(/<style>[\s\S]*?<\/style>\s*/g, "")
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escaped}</title>`)
    .replace(/^\s*<svg/, `<svg role="img" aria-label="${escaped}" class="diagram-svg"`)
    .trim();
}
