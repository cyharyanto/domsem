// Each unit as a self-contained Markdown file, for agents and other readers.
import type { APIRoute } from "astro";
import { unitMarkdown } from "@domsem/books";
import type { Unit } from "@domsem/curriculum";
import { curriculum, index, REVISION, changedAt } from "../../../lib/site.ts";

export function getStaticPaths() {
  return index.units.map((unit) => ({ params: { slug: unit.meta.slug }, props: { unit } }));
}

export const GET: APIRoute = ({ props }) => {
  const unit = props.unit as Unit;
  const md = unitMarkdown(curriculum, unit, {
    version: REVISION.version,
    revision: REVISION.commit.slice(0, 12),
    lastChanged: changedAt(unit.file),
  });
  return new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
