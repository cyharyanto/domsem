// Generated editions. Never edited by hand: they are compiled from the units.
import type { APIRoute } from "astro";
import { compileEdition } from "@domsem/books";
import { curriculum, REVISION } from "../../lib/site.ts";

export function getStaticPaths() {
  return curriculum.editions.map((e) => ({ params: { edition: e.id }, props: { edition: e } }));
}

export const GET: APIRoute = ({ props }) => {
  const md = compileEdition(curriculum, props.edition, { version: REVISION.version, revision: REVISION.commit.slice(0, 12) });
  return new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
