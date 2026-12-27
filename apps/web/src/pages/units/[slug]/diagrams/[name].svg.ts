// Each unit's diagrams as files, for the Markdown copies and anyone who opens
// one on its own. On the unit's page the same SVG is placed inline.
import type { APIRoute } from "astro";
import { readFileSync } from "node:fs";
import { bodyImages, imagePath } from "@domsem/curriculum";
import { ROOT, index } from "../../../../lib/site.ts";

export function getStaticPaths() {
  return index.units.flatMap((unit) =>
    bodyImages(unit.body).map(({ src }) => ({
      params: { slug: unit.meta.slug, name: src.replace(/^diagrams\//, "").replace(/\.svg$/, "") },
      props: { file: imagePath(ROOT, unit.file, src) },
    })),
  );
}

export const GET: APIRoute = ({ props }) =>
  new Response(readFileSync((props as { file: string }).file, "utf8"), { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
