// Markdown handling shared by every delivery mode.
//
// Curriculum Markdown is CommonMark + GFM with no raw HTML. Cross-references
// use `unit:<id>` links so they survive renames, moves and translation.
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { toString } from "mdast-util-to-string";
import type { Root as MdRoot } from "mdast";
import type { Root as HastRoot, Element } from "hast";
import { UNIT_LINK } from "./ids.ts";

export function parseMarkdown(body: string): MdRoot {
  const processor = unified().use(remarkParse).use(remarkGfm);
  return processor.runSync(processor.parse(body)) as MdRoot;
}

/** Structural problems in a Markdown body, as plain messages. */
export function lintMarkdown(body: string, knownUnit: (id: string) => boolean): string[] {
  const tree = parseMarkdown(body);
  const messages: string[] = [];
  const used = new Set<string>();
  const defined = new Set<string>();

  visit(tree, (node) => {
    const line = node.position?.start.line;
    const at = line ? ` (line ${line})` : "";
    switch (node.type) {
      case "html":
        messages.push(`raw HTML is not allowed${at}`);
        break;
      case "heading":
        if (node.depth === 1) messages.push(`level-1 heading; the title comes from metadata${at}`);
        break;
      case "footnoteReference":
        used.add(node.identifier);
        break;
      case "footnoteDefinition":
        if (defined.has(node.identifier)) messages.push(`footnote [^${node.label}] defined twice${at}`);
        defined.add(node.identifier);
        break;
      case "link":
      case "definition": {
        const m = UNIT_LINK.exec(node.url);
        if (node.url.startsWith("unit:") && !m) messages.push(`malformed unit link ${node.url}${at}`);
        if (m && !knownUnit(m[1]!)) messages.push(`link to unknown unit ${m[1]}${at}`);
        break;
      }
      case "text":
        if (/\{\{|\{%/.test(node.value)) messages.push(`template syntax left in text${at}`);
        // GFM only parses [^x] as a reference when x is defined; otherwise it
        // stays literal text and the citation silently disappears.
        for (const m of node.value.matchAll(/\[\^([^\]\s]+)\]/g)) {
          messages.push(`footnote [^${m[1]}] is cited but not defined${at}`);
        }
        break;
    }
  });

  for (const id of used) if (!defined.has(id)) messages.push(`footnote [^${id}] is cited but not defined`);
  for (const id of defined) if (!used.has(id)) messages.push(`footnote [^${id}] is defined but never cited`);
  return messages;
}

export interface Heading {
  id: string;
  text: string;
}

export interface Rendered {
  html: string;
  /** Level-2 headings, for on-page navigation. */
  headings: Heading[];
  /** Plain text, for search and retrieval. */
  text: string;
}

export interface RenderOptions {
  /** Maps a unit id to its public URL. */
  unitHref: (id: string) => string | undefined;
  footnoteLabel?: string;
  /** The page-ready SVG for a diagram image, or undefined to leave the image as it is. */
  inlineImage?: (src: string, alt: string) => string | undefined;
}

export function renderMarkdown(body: string, opts: RenderOptions): Rendered {
  const headings: Heading[] = [];

  const resolveUnitLinks = () => (tree: MdRoot) => {
    visit(tree, ["link", "definition"], (node) => {
      if (node.type !== "link" && node.type !== "definition") return;
      const m = UNIT_LINK.exec(node.url);
      if (!m) return;
      const href = opts.unitHref(m[1]!);
      if (!href) throw new Error(`unresolved unit link ${node.url}`);
      node.url = href + (m[2] ?? "");
    });
  };

  const collectHeadings = () => (tree: HastRoot) => {
    visit(tree, "element", (el: Element) => {
      if (el.tagName !== "h2" || typeof el.properties.id !== "string") return;
      if (el.properties.id === "footnote-label") return;
      headings.push({ id: el.properties.id, text: hastText(el) });
    });
  };

  // A quotation that opens with "**Story**" (see citations.ts) becomes a story box.
  const storyBoxes = () => (tree: HastRoot) => {
    visit(tree, "element", (el: Element) => {
      if (el.tagName !== "blockquote") return;
      const first = el.children.find((c): c is Element => c.type === "element");
      const strong = first?.children.length === 1 ? first.children[0] : undefined;
      if (first?.tagName !== "p" || strong?.type !== "element" || strong.tagName !== "strong" || hastText(strong) !== "Story") return;
      el.tagName = "aside";
      el.properties = { className: ["story"], ariaLabel: "Story" };
      first.properties = { className: ["story-label"], ariaHidden: "true" };
      first.children = [{ type: "text", value: "Story" }];
    });
  };

  // A paragraph holding only a diagram becomes a figure with the SVG in place.
  const diagrams = () => (tree: HastRoot) => {
    if (!opts.inlineImage) return;
    visit(tree, "element", (el: Element, index, parent) => {
      if (el.tagName !== "p" || !parent || index === undefined) return;
      const kids = el.children.filter((c) => !(c.type === "text" && !c.value.trim()));
      const img = kids[0];
      if (kids.length !== 1 || img?.type !== "element" || img.tagName !== "img") return;
      const svg = opts.inlineImage!(String(img.properties.src ?? ""), String(img.properties.alt ?? ""));
      if (!svg) return;
      // A raw node: the SVG was checked by validation, and the Markdown itself still allows no HTML.
      parent.children[index] = { type: "raw", value: `<figure class="diagram">${svg}</figure>` } as unknown as Element;
    });
  };

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(resolveUnitLinks)
    // Raw HTML is dropped (allowDangerousHtml is off); lint rejects it earlier.
    .use(remarkRehype, { footnoteLabel: opts.footnoteLabel ?? "References", footnoteLabelTagName: "h2" })
    .use(rehypeSlug)
    .use(storyBoxes)
    .use(diagrams)
    .use(collectHeadings)
    // Only the diagram raw nodes above pass through; Markdown's own HTML was dropped by remark-rehype.
    .use(rehypeStringify, { allowDangerousHtml: true });

  const mdast = processor.parse(body);
  const text = toString(mdast);
  const html = processor.stringify(processor.runSync(mdast) as HastRoot);
  return { html, headings, text };
}

function hastText(node: Element | HastRoot): string {
  let out = "";
  visit(node, "text", (t) => {
    out += t.value;
  });
  return out.trim();
}
