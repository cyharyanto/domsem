# Architecture

**Objective:** prepare parents before their children need them to be prepared. Every component exists to increase a parent's capacity to fulfil their vocation, not the family's dependence on this project.

The direction is set in [issue #1](https://github.com/cyharyanto/domsem/issues/1). This document records the outcomes the system must hold, and the mechanisms that currently hold them. Each mechanism is one way of meeting its outcome, and can be replaced by another that meets it as well.

## Outcomes and mechanisms

| Outcome | Mechanism today | How it is checked |
|---|---|---|
| **One canonical curriculum.** Website, editions and agent teach the same thing. | Markdown units in `curriculum/`, read only through `packages/curriculum` (schema, loader, validator, renderer). Editions are compiled, never hand-edited. | `pnpm validate`; edition tests compile the whole curriculum and check every footnote resolves. |
| **Stable identity.** Links and references survive renames, moves and translation. | Permanent ids (`ds-NNNN`); `unit:` links resolved at build; `/u/<id>/` permalinks; old URLs redirected from metadata. | Validator rejects duplicate ids, unknown targets and doubly claimed old URLs; build refuses redirects that shadow pages; site tests check every internal link. |
| **Honest provenance.** Readers can tell teaching from interpretation, and reviewed from unreviewed. | `authority` on source records; review status on every unit, shown on every page; "editorial review is not ecclesiastical approval" stated wherever review appears. | Schema requires review status; `unit-v1` requires sources. Doctrinal accuracy is checked by people, not code. |
| **Parent-first curriculum.** Parents are the learners. | Stage and domain spine; `unit-v1` contract requires a parent audience, capabilities and sources; navigation by stage with "earlier" and "prepare ahead". | Schema refinement on `unit-v1`. |
| **Public and independent.** The curriculum works without accounts, AI or a server. | Pre-rendered static site; build-time search index (Pagefind); downloadable editions. | Site tests: no third-party origins, no inline script. |
| **Safe to serve.** Pages cannot be made to run foreign code. | No raw HTML in content; strict Content-Security-Policy (`default-src 'none'`), with only WebAssembly added on the search page. | Validator rejects raw HTML; site tests reject inline script and style and external origins. |
| **Identifiable deployments.** Anyone can tell which source revision is live. | Commit in every page footer and in `/version.json`; Wrangler deployment message is the commit. | Site test checks `/version.json`. |
| **Correct licensing.** | `REUSE.toml`: software AGPL-3.0-or-later, curriculum CC BY-NC 4.0; licence texts in `LICENSES/`. | `reuse lint` in CI. |

## Repository

```text
curriculum/            canonical content (CC BY-NC 4.0); see docs/curriculum.md
packages/curriculum/   schema, loading, validation, rendering, graph queries
tooling/books/         edition compiler (PDF and EPUB to follow)
apps/web/              Astro static site, Wrangler config, redirect generation
docs/                  this document and the content contract
LICENSES/              licence texts
```

`packages/agent/` and `skills/` will be added with the agent; they are not created empty.

## Hosting and cost

The site is deployed to Cloudflare Workers as **static assets only**: `apps/web/wrangler.jsonc` has no `main` script. Cloudflare's documentation states that "requests to static assets are free and unlimited" and that "only requests that hit a Worker will count against your limits and your bill" ([pricing](https://developers.cloudflare.com/workers/platform/pricing/), [static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). Redirects (`_redirects`) and headers (`_headers`) are applied without a script.

So the cost of serving the public curriculum does not grow with traffic, including hostile traffic. Three things would change that, and the site tests fail if the first two appear:

- adding a `main` script that runs on asset requests;
- setting `run_worker_first`;
- enabling Workers Caching, which bills cached asset requests per request.

Static asset limits that apply: 25 MiB per file; 20,000 files per version (Free) or 100,000 (Paid); 2,000 static redirects; 100 header rules.

## Planned dynamic surfaces

Two future surfaces are not part of the issue yet and are recorded here so the static site does not have to be restructured for them:

- **Parents network:** free sign-up, accounts.
- **Agent:** paid subscription. Browser-direct BYOK inference (issue #1, section 8) needs no server; a hosted mode would be the subscription.

Both must be separate Workers on their own routes or subdomains (for example `app.` or `/api/*` on a different Worker), never a script in front of the static assets. That keeps the public curriculum unmetered and lets each dynamic surface carry its own controls: authentication before any metered work, rate limiting, a per-invocation CPU limit, and an account spending limit, which Cloudflare provides on the Workers Paid plan to block new invocations past a threshold. The curriculum must remain fully usable without either surface.

## Locales and variants

**Locales.** A translation shares its unit's `id` and has its own `locale`. When a second locale is published, it gets its own URL prefix (for example `/id/` for Bahasa Indonesia), `hreflang` alternates between translations, and a sitemap per locale.

**A secular variant for non-Catholic parents** is a separate question from language, and must not dilute the Catholic curriculum, either for readers or in search. The intended design:

- Secular units are their own units with their own ids, not alternate renderings of Catholic units. A field such as `adapted_from` links a secular unit to the unit it was adapted from, so corrections can be traced across.
- A `tradition` field (or equivalent) separates the two curricula. The validator forbids a Catholic unit from depending on a secular one, and the reverse wherever the dependency carries faith content.
- The secular variant lives under its own URL prefix with its own landing page, navigation, sitemap and site name in search results. The Catholic curriculum stays at the root.
- Each page is canonical for itself. `hreflang` is used only for languages, never to relate the two variants. Where a unit is genuinely identical in both (for example, pure developmental guidance), it is published once, in one variant, with a canonical URL, and linked from the other; it is not duplicated.

None of this is built yet. The decisions to make first: the variant's name and URL prefix, and which domains (for example human development, pedagogy) can be shared outright.
