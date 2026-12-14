// Generated editions. Never edited by hand: they are compiled from the units.
import type { APIRoute } from "astro";
import { compileEdition } from "@domsem/books";
import { curriculum, REVISION, SITE } from "../../lib/site.ts";

export function getStaticPaths() {
  return curriculum.editions.map((e) => ({ params: { edition: e.id } }));
}

export const GET: APIRoute = ({ params }) => {
  const edition = curriculum.editions.find((e) => e.id === params.edition)!;
  const md = compileEdition(curriculum, edition, { siteUrl: SITE.origin, revision: REVISION.commit.slice(0, 12) });
  return new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
