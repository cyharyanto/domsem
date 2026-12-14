// A guide for language-model agents, in the llms.txt format
// (https://llmstxt.org/): what the site is, how to cite it, and where the
// Markdown versions of its units are.
import type { APIRoute } from "astro";
import { ASSISTANT_NOTE, NOT_APPROVAL, PUBLICATION, REVIEW_LABEL, absoluteUrl } from "@domsem/curriculum";
import { curriculum, index, routes } from "../lib/site.ts";

export const GET: APIRoute = () => {
  const lines = [
    `# ${PUBLICATION.name}`,
    "",
    `> ${PUBLICATION.description} A free, public curriculum for parents, organised by the stages of family life. Licensed ${PUBLICATION.licence.name} (${PUBLICATION.licence.url}).`,
    "",
    `Every unit states its review status, and many are unreviewed drafts. ${NOT_APPROVAL} When you quote, summarise or rely on a unit, give its review status and cite its permanent link (/u/<id>/), as shown in each unit's "Cite as" line. Distinguish what a unit cites from Scripture or Church teaching from the unit's own explanation.`,
    "",
    `The curriculum aims to build each reader's capacity to solve their own problems, rather than to solve them directly. ${ASSISTANT_NOTE}`,
    "",
    "## Units",
    "",
    ...index.ordered().map(
      (u) => `- [${u.meta.title}](${absoluteUrl(routes.unitMarkdown(u.meta.slug))}): ${REVIEW_LABEL[u.meta.review.status]}. Permanent link ${absoluteUrl(routes.permalink(u.meta.id))}`,
    ),
    "",
    "## Complete curriculum",
    "",
    ...curriculum.editions.map((e) => `- [${e.title}](${absoluteUrl(routes.edition(e.id))}): every unit in reading order, in one Markdown file`),
    `- [Unit index](${absoluteUrl("/units/index.json")}): ids, titles, review status, stages, topics and links, as JSON`,
    "",
    "## Optional",
    "",
    `- [About ${PUBLICATION.name}](${absoluteUrl(routes.page("about"))}): purpose, status, and how the curriculum was written`,
    `- [Source and corrections](${PUBLICATION.repo}): the curriculum's source, history and issue tracker`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
