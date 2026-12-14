// Public URL paths. Every component builds links through these, so the URL
// scheme is defined once.
export const routes = {
  /** Readable, canonical page of a unit. */
  unit: (slug: string) => `/units/${slug}/`,
  /** Permanent link to a unit; redirects to its current page. */
  permalink: (id: string) => `/u/${id}/`,
  /** Markdown version of a unit, for agents. */
  unitMarkdown: (slug: string) => `/units/${slug}/index.md`,
  stage: (id: string) => `/stages/${id}/`,
  domain: (id: string) => `/domains/${id}/`,
  page: (slug: string) => `/${slug}/`,
  edition: (id: string) => `/downloads/${id}.md`,
} as const;

/** Top-level path segments the site itself uses; pages may not take these slugs. */
export const RESERVED_SLUGS = ["u", "units", "stages", "domains", "search", "downloads", "pagefind", "js"] as const;
