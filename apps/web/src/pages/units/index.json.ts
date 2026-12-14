// A machine-readable index of every unit: identity, status, topics and where
// to read it, as HTML or Markdown.
import type { APIRoute } from "astro";
import { PUBLICATION, REVIEW_LABEL, absoluteUrl } from "@domsem/curriculum";
import { index, routes, REVISION, changedAt } from "../../lib/site.ts";

export const GET: APIRoute = () => {
  const body = {
    publication: PUBLICATION.name,
    version: REVISION.version,
    licence: { name: PUBLICATION.licence.name, url: PUBLICATION.licence.url },
    units: index.ordered().map((u) => ({
      id: u.meta.id,
      title: u.meta.title,
      ...(u.meta.summary ? { summary: u.meta.summary } : {}),
      locale: u.meta.locale,
      review_status: u.meta.review.status,
      review_label: REVIEW_LABEL[u.meta.review.status],
      stages: u.meta.stages,
      domains: u.meta.domains,
      audience: u.meta.audience,
      permalink: absoluteUrl(routes.permalink(u.meta.id)),
      html: absoluteUrl(routes.unit(u.meta.slug)),
      markdown: absoluteUrl(routes.unitMarkdown(u.meta.slug)),
      last_changed: changedAt(u.file),
    })),
  };
  return new Response(JSON.stringify(body, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
