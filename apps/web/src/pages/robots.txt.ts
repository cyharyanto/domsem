// Crawling policy. Search engines and assistants that read pages on a
// reader's behalf are welcome; crawlers that collect text to train AI models
// are asked to stay out, in line with the curriculum's non-commercial licence.
// robots.txt is a request, not an enforcement mechanism.
import type { APIRoute } from "astro";
import { absoluteUrl } from "@domsem/curriculum";

/** Crawlers documented by their operators as collecting training data. */
const TRAINING_CRAWLERS = ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Applebot-Extended"];

export const GET: APIRoute = () => {
  const lines = [
    "User-agent: *",
    // Content Signals (https://blog.cloudflare.com/content-signals-policy/): search and AI answers yes, model training no.
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "",
    ...TRAINING_CRAWLERS.flatMap((agent) => [`User-agent: ${agent}`, "Disallow: /", ""]),
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
