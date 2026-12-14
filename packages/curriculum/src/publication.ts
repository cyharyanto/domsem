// The publication's identity, shared by every delivery mode: the website,
// generated editions, agent-readable files and citations.
export const PUBLICATION = {
  name: "Formed Parents",
  project: "Domestic Seminary",
  tagline: "Preparing parents. Forming generations.",
  description: "A lifelong Catholic formation resource, beginning before parenthood.",
  origin: "https://formedparents.org",
  repo: "https://github.com/cyharyanto/domsem",
  locale: "en",
  licence: {
    id: "CC-BY-NC-4.0",
    name: "CC BY-NC 4.0",
    url: "https://creativecommons.org/licenses/by-nc/4.0/",
  },
} as const;

/** Absolute URL of a site path. */
export const absoluteUrl = (path: string): string => new URL(path, PUBLICATION.origin).href;
