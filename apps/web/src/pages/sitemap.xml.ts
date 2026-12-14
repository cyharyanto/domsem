import type { APIRoute } from "astro";
import { SITE, index, curriculum, unitPath, stagePath, domainPath, lastChanged } from "../lib/site.ts";

export const GET: APIRoute = () => {
  const entries: { path: string; lastmod?: string }[] = [
    { path: "/" },
    { path: "/stages/" },
    { path: "/domains/" },
    ...index.stages.map((s) => ({ path: stagePath(s.id) })),
    ...index.domains.map((d) => ({ path: domainPath(d.id) })),
    ...index.units.map((u) => ({ path: unitPath(u.meta.slug), lastmod: lastChanged(u.file) })),
    ...curriculum.pages.filter((p) => p.meta.locale === SITE.locale).map((p) => ({ path: `/${p.meta.slug}/`, lastmod: lastChanged(p.file) })),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (e) => `  <url><loc>${new URL(e.path, SITE.origin).href}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`,
    ),
    "</urlset>",
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "application/xml" } });
};
