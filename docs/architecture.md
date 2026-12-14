# Architecture

**Objective:** prepare parents before their children need them to be prepared. Every component exists to increase a parent's capacity to fulfil their vocation, never the family's dependence on this project.

Formed Parents is a lifelong Catholic formation resource for parents, beginning before they have a child. The parent is the primary learner, the child the primary beneficiary, and the family the formative environment. The child's development sets what the parent needs to learn next. Formed Parents complements parish life, sacramental preparation and existing adult formation.

Three commitments shape the system:

- **One canonical curriculum, several ways to receive it.** The curriculum is written once; the website, the generated editions, the agent-readable files and the agent all derive from it.
- **Each layer stands on its own.** The curriculum is usable without the website; the website and editions are useful without AI; the agent consumes the curriculum and teaches only what it contains.
- **Capacity, not dependence.** Every component exists to make parents more able to form their children.

This document records the outcomes the system must hold, the class of mechanism that holds each, and the mechanism used in our case. Each mechanism is one way of meeting its outcome and can be replaced by another that meets it as well.

## Outcomes and mechanisms

| Outcome | Class of mechanism, and our case | How it is checked |
|---|---|---|
| **One canonical curriculum.** Website, editions, agent files and agent teach the same thing. | A single validated source read through one library. In our case, Markdown units in `curriculum/`, read only through `packages/curriculum`; editions and agent files are compiled from it. | Validation on every build; the complete edition compiles with every footnote resolving. |
| **Stable identity.** Links and references survive renames, moves and translation. | Permanent, meaningless identifiers, separate from readable addresses. In our case, random 10-hex-character ids giving permanent links `/u/<id>/`, readable URLs `/units/<slug>/` with old slugs redirected, and `unit:` cross-references resolved at build. | Validation rejects duplicate or malformed ids, clashing slugs and unresolved references; the build refuses redirects that would shadow a page; site tests check every internal link and anchor. |
| **Honest provenance.** Readers can tell teaching from interpretation, and reviewed from unreviewed. | Authority recorded on sources, and review status on every unit, shown wherever the unit appears. In our case, an `authority` field on source records, a status badge and explanation on every unit page, and the status in every edition and agent file. | The schema requires a review status; `unit-v1` units require sources. Doctrinal accuracy is judged by people. |
| **Parent-first curriculum.** Parents are the learners. | A spine of family stages and formation domains, and a unit contract written for parents. In our case, `spine.yaml` and the `unit-v1` contract. | Schema rules on `unit-v1`. |
| **Public and independent.** The curriculum works without accounts, AI or a server. | Pre-rendered static pages, a search index built at build time, and downloadable editions. In our case, Astro, Pagefind and compiled Markdown editions. | Site tests confirm every page loads from the site's own origin. |
| **Safe to serve.** Pages run only the site's own code. | Content without raw HTML, and a strict content security policy. In our case, validation rejects raw HTML, and `_headers` carries one base policy (`default-src 'none'`), widened only where search needs WebAssembly and its icons. | Site tests reject inline script and style and foreign origins, and check every policy keeps the base directives and that search keeps its allowance. |
| **Private by construction.** Reading involves only the hosting provider's request processing. | Static pages with no accounts, forms, storage, analytics or third-party loads; the privacy policy describes what the build contains. | Site tests reject foreign origins and inline code. |
| **Usable by everyone.** WCAG 2.2 level AA, phones first. | Standard HTML, tested in a real browser. In our case, axe-core rules run in headless Chromium in both colour schemes and at phone and desktop sizes, plus reflow at 320 px; see [accessibility.md](accessibility.md). | `pnpm test:a11y` in CI, and the manual checklist before releases that change templates or behaviour. |
| **Readable by search engines and agents.** Each page is found once, at one address, and agents can read and cite units accurately. | Canonical URLs, a sitemap and structured data for search; per-unit Markdown and a site guide for agents, kept out of search results. In our case, JSON-LD on unit pages, `/units/<slug>/index.md`, `/llms.txt` and `/units/index.json` with `noindex`. | Site tests check canonical URLs and the sitemap; the build compiles every unit's Markdown. |
| **Identifiable deployments.** Anyone can tell which release and source revision are live. | Releases cut from the commit history, and production deployed only from release tags. In our case, semantic versions cut by release-please, deployed by a workflow that accepts only `vX.Y.Z` tags; the version and commit appear in every page footer and `/version.json`. | The deploy workflow rejects other inputs; site tests check `/version.json`. |
| **Correct licensing.** | Per-path licence declarations. In our case, `REUSE.toml`: software AGPL-3.0-or-later, curriculum CC BY-NC 4.0. | `reuse lint` in CI. |

## How it works

The machinery is described in [pipeline.md](pipeline.md) (from curriculum to outputs), [website.md](website.md) (what the site serves), [operations.md](operations.md) (from a change to production) and [accessibility.md](accessibility.md). [docs/README.md](README.md) has the overview diagram and the repository layout.

## Hosting and cost

**Outcome:** the cost of serving the public curriculum stays flat as traffic grows, including hostile traffic.

**Class:** static files served by a content delivery network whose pricing does not meter requests for static files, with no code running per request.

**In our case:** Cloudflare Workers serving static assets only: `apps/web/wrangler.jsonc` defines no Worker script. Cloudflare documents that "requests to static assets are free and unlimited" and that "only requests that hit a Worker will count against your limits and your bill" ([pricing](https://developers.cloudflare.com/workers/platform/pricing/), [static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). Redirects and response headers are applied from static files (`_redirects`, `_headers`).

Three changes would bring per-request billing; site tests fail if either of the first two appears:

- a Worker script that runs on asset requests;
- `run_worker_first`;
- Workers Caching, which bills cached asset requests per request.

The provider's documented static limits apply, such as 25 MiB per file, 20,000 files per version on the free plan, 2,000 static redirects and 100 header rules.

## This repository and what lies outside it

This repository is the **free, public-facing** part of Formed Parents: the canonical curriculum, the website that publishes it to anonymous readers, the generated editions and agent files, and the agent's recipe and browser runtime (planned). It holds public content and code only.

Two further services are planned, recorded here so this repository can stay as it is when they arrive:

- **Parents network (`domsem-network`), in a separate repository.** Its own deployment and data, with free sign-up for parents to join the network.
- **Agent subscription.** The agent is offered on a subscription basis. Its browser-direct mode runs entirely in the reader's browser (see [The agent](#the-agent-planned)); where a hosted, subscription-backed mode would run is yet to be decided.

```mermaid
flowchart LR
  subgraph this["This repository (free, public, anonymous)"]
    CUR["Curriculum"]
    WEB["Website<br/>formedparents.org<br/>static files only"]
    ED["Editions and agent files"]
    AG["Agent recipe and<br/>browser runtime (planned)"]
  end
  subgraph net["domsem-network (separate repository)"]
    NW["Parents network<br/>accounts, free sign-up"]
  end
  SUB["Agent subscription<br/>(hosting to be decided)"]

  CUR --> WEB
  CUR --> ED
  CUR -.-> AG
  NW -. "links to public pages" .-> WEB
  SUB -.-> AG
```

The boundary is held by structure: this repository has no means to authenticate a user or store their data, so the public site holds nothing about its readers to disclose. Dynamic services run as separate deployments on their own routes or subdomains, never as code in front of the static site. That keeps the public curriculum unmetered and lets each dynamic service carry its own controls, such as authentication before any metered work, rate limiting, a per-request CPU limit and an account spending limit (in our case, Cloudflare's Workers spending limit, which blocks new invocations past a threshold while static files keep being served). The curriculum stays fully usable on its own.

## The agent (planned)

The agent helps a parent apply the curriculum to their own family: it establishes the family's situation, finds the parent's actual formation need, retrieves the relevant units, prerequisites and sources, explains the reasoning behind them, and helps the parent prepare conversations and practices. It names gaps in the curriculum, and it preserves doctrinal meaning, moral distinctions, attribution and qualifications while adapting language and examples. It supports parents; parental judgement and the Church's authority remain where they are.

Its browser-direct mode keeps the project out of the inference path:

- The parent chooses the inference provider, endpoint, model and API key, such as an Anthropic Messages or OpenAI-compatible endpoint, including local ones where the browser allows.
- The browser does the retrieval, context assembly and orchestration, and sends requests straight to the chosen provider.
- Keys live in memory only and are gone on reload; they must never be written to storage, URLs, logs or exports. Family context stays in the page unless the parent chooses to keep it locally.
- The page shows where requests go and what they contain, and reports a failed request (for example, a provider that refuses browser requests) to the parent. Requests must never be routed through a proxy without the parent's knowledge.

This keeps prompts and keys away from the project's infrastructure; the chosen provider, browser extensions or compromised page code may still see them. A hosted mode, if added for the subscription, needs explicit opt-in, its own privacy guarantees, server-held credentials and spending controls.

The agent reads the same versioned curriculum as the website, through `packages/curriculum` and the per-unit Markdown, with bounded retrieval. Its recipe, runtime and the curriculum stay separately identifiable.

## Locales and layers

**Locales.** A translation shares its unit's id and has its own `locale`. When a second locale is published, it gets its own URL prefix (for example `/id/` for Bahasa Indonesia), `hreflang` links between translations, and a sitemap per locale.

**Layers of grounding.** Formation will eventually be offered at three nested layers, each building on the one before:

1. **Secular:** philosophy, empirical research and professional guidance, for any parent.
2. **Christian:** adds Scripture, read in a broadly shared, non-denominational way.
3. **Catholic:** adds magisterial teaching, the Fathers and saints, the sacraments and the Church's liturgical life. This is the complete curriculum, and the site's identity.

The layers are nested. A secular unit is equally part of the Christian and Catholic curricula, so there is one curriculum, and the secular and Christian offerings are narrower views of it. This keeps the Catholic curriculum whole and gives every piece of content one canonical home.

The intended mechanism, yet to be built:

- Each unit declares the layer it is grounded in, with a field such as `grounding: secular | christian | catholic`.
- The grounding follows from the unit's sources, and validation enforces it: a secular unit cites only records such as `philosophy`, `empirical-research` and `professional-guidance`; a Christian unit may add `scripture`; a Catholic unit may also cite `magisterium` and `church-father-or-doctor`.
- Dependencies point inward: a unit may depend on units of its own layer or an outer one, so a secular pathway leads only into material it can stand on. Validation enforces this too.
- Where a single topic needs different treatments, they are separate units linked by prerequisites (the Catholic unit builds on the secular one).

Search and readers:

- Every unit has one canonical URL. The secular and Christian offerings are entry points, with their own landing pages and stage navigation filtered by grounding, that link to the canonical unit pages. The Catholic site stays at the root.
- Unit pages state their grounding visibly, so every reader knows what a page assumes and where the specifically Catholic treatment continues.
- `hreflang` relates languages only.

Decisions to make first: the names and URL prefixes of the secular and Christian entry points, and whether grounding is declared per unit or per section.
