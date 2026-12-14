// Canonical pages only. Permanent links and redirects are left out, and
// lastmod is the last commit to the page's source, so it changes only when
// the content does.
import type { APIRoute } from "astro";
import { absoluteUrl } from "@domsem/curriculum";
import { SITE, index, curriculum, routes, changedAt } from "../lib/site.ts";

export const GET: APIRoute = () => {
  const entries: { path: string; lastmod?: string }[] = [
    { path: "/" },
    { path: "/stages/" },
    { path: "/domains/" },
    ...index.stages.map((s) => ({ path: routes.stage(s.id) })),
    ...index.domains.map((d) => ({ path: routes.domain(d.id) })),
    ...index.units.map((u) => ({ path: routes.unit(u.meta.slug), lastmod: changedAt(u.file) })),
    ...curriculum.pages.filter((p) => p.meta.locale === SITE.locale).map((p) => ({ path: routes.page(p.meta.slug), lastmod: changedAt(p.file) })),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map((e) => `  <url><loc>${absoluteUrl(e.path)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`),
    "</urlset>",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
