# Architecture

**Objective:** prepare parents before their children need them to be prepared. Every component exists to increase a parent's capacity to fulfil their vocation, not the family's dependence on this project.

Formed Parents is a lifelong Catholic formation resource for parents, beginning before they have a child. The parent is the primary learner, the child the primary beneficiary, and the family the formative environment. The child's development sets what the parent needs to learn next. Formed Parents complements parish life, sacramental preparation and existing adult formation; it does not replace them.

Three commitments shape the system:

- **One canonical curriculum, several ways to receive it.** The curriculum is written once; the website, the generated editions and the agent all derive from it.
- **Each layer stands without the next.** The curriculum is usable without the website; the website and editions are useful without AI; the agent consumes the curriculum and never defines its teaching.
- **Capacity, not dependence.** Every component exists to make parents more able to form their children, not to make families rely on this project.

This document records the outcomes the system must hold, and the mechanisms that currently hold them. Each mechanism is one way of meeting its outcome, and can be replaced by another that meets it as well.

## Outcomes and mechanisms

| Outcome | Mechanism today | How it is checked |
|---|---|---|
| **One canonical curriculum.** Website, editions and agent teach the same thing. | Markdown units in `curriculum/`, read only through `packages/curriculum` (schema, loader, validator, renderer). Editions are compiled, never hand-edited. | `pnpm validate`; edition tests compile the whole curriculum and check every footnote resolves. |
| **Stable identity.** Links and references survive renames, moves and translation. | Random, unordered ids (10 hex characters from a secure generator) that never change, giving permanent links `/u/<id>/`; readable URLs `/units/<slug>/`, with previous slugs redirected; `unit:` links resolved at build; v0.1 URLs redirected from metadata. | Validator rejects duplicate ids, slugs that clash with current or previous slugs, unknown targets and doubly claimed old URLs; build refuses redirects that shadow pages; site tests check every internal link. |
| **Honest provenance.** Readers can tell teaching from interpretation, and reviewed from unreviewed. | `authority` on source records; review status on every unit, shown on every page; "editorial review is not ecclesiastical approval" stated wherever review appears. | Schema requires review status; `unit-v1` requires sources. Doctrinal accuracy is checked by people, not code. |
| **Parent-first curriculum.** Parents are the learners. | Stage and domain spine; `unit-v1` contract requires a parent audience, capabilities and sources; navigation by stage with "earlier" and "prepare ahead". | Schema refinement on `unit-v1`. |
| **Public and independent.** The curriculum works without accounts, AI or a server. | Pre-rendered static site; build-time search index (Pagefind); downloadable editions. | Site tests: no third-party origins, no inline script. |
| **Safe to serve.** Pages cannot be made to run foreign code. | No raw HTML in content; strict Content-Security-Policy (`default-src 'none'`) generated from one base policy, relaxed only for search: WebAssembly for Pagefind and `data:` images for its icons. | Validator rejects raw HTML; site tests reject inline script and style and external origins, and check every path's policy keeps the base directives. |
| **Identifiable deployments.** Anyone can tell which release and source revision are live. | Production is deployed only from semver release tags cut by release-please; release version and commit in every page footer and in `/version.json`; the Cloudflare version is tagged with the release. | Deploy workflow rejects anything but a `vX.Y.Z` tag; site test checks `/version.json` against `package.json`. |
| **Correct licensing.** | `REUSE.toml`: software AGPL-3.0-or-later, curriculum CC BY-NC 4.0; licence texts in `LICENSES/`. | `reuse lint` in CI. |

## How it works

The machinery is described in [pipeline.md](pipeline.md) (from curriculum to outputs), [website.md](website.md) (what the site serves) and [operations.md](operations.md) (from a change to production). [docs/README.md](README.md) has the overview diagram and the repository layout.

## Hosting and cost

The site is deployed to Cloudflare Workers as **static assets only**: `apps/web/wrangler.jsonc` has no `main` script. Cloudflare's documentation states that "requests to static assets are free and unlimited" and that "only requests that hit a Worker will count against your limits and your bill" ([pricing](https://developers.cloudflare.com/workers/platform/pricing/), [static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)). Redirects (`_redirects`) and headers (`_headers`) are applied without a script.

So the cost of serving the public curriculum does not grow with traffic, including hostile traffic. Three things would change that, and the site tests fail if the first two appear:

- adding a `main` script that runs on asset requests;
- setting `run_worker_first`;
- enabling Workers Caching, which bills cached asset requests per request.

Static asset limits that apply: 25 MiB per file; 20,000 files per version (Free) or 100,000 (Paid); 2,000 static redirects; 100 header rules.

## This repository and what lies outside it

This repository is the **free, public-facing** part of Formed Parents: the canonical curriculum, the website that publishes it anonymously, the generated editions, and the agent's recipe and browser runtime (planned). It holds no accounts, no user data and no server code.

Two further surfaces are planned. They are recorded here so this repository does not have to be restructured for them:

- **Parents network (`domsem-network`): outside this repository.** A separate project with its own repository, deployment and data, offering free sign-up for parents to join the network. It does not need the agent.
- **Agent subscription.** The agent is offered on a subscription basis. Its browser-direct mode needs no server (see [The agent](#the-agent-planned)). Where a hosted, subscription-backed mode would live is not decided.

```mermaid
flowchart LR
  subgraph this["This repository (free, public, anonymous)"]
    CUR["Curriculum"]
    WEB["Website<br/>formedparents.org<br/>static assets only"]
    ED["Editions"]
    AG["Agent recipe and<br/>browser runtime (planned)"]
  end
  subgraph net["domsem-network (separate repository)"]
    NW["Parents network<br/>accounts, free sign-up"]
  end
  SUB["Agent subscription<br/>(hosting not decided)"]

  CUR --> WEB
  CUR --> ED
  CUR -.-> AG
  NW -. "links to public pages" .-> WEB
  SUB -.-> AG
```

The boundary is enforced by structure: this repository contains nothing that can authenticate a user or store their data, so the public site cannot leak what it never holds. Dynamic services run as their own Workers on their own routes or subdomains, never as a script in front of these static assets. That keeps the public curriculum unmetered, and lets each dynamic service carry its own controls: authentication before any metered work, rate limiting, a per-invocation CPU limit, and an account spending limit (Workers Paid), which blocks new invocations past a threshold while static assets keep being served. The curriculum must remain fully usable without any of them.

## The agent (planned)

The agent helps a parent apply the curriculum to their own family: it establishes the family's situation, finds the parent's actual formation need, retrieves the relevant units, prerequisites and sources, explains the reasoning behind them, and helps the parent prepare conversations and practices. It names gaps in the curriculum rather than filling them, and preserves doctrinal meaning, moral distinctions, attribution and qualifications while adapting language and examples. It is not a catechist for children, a substitute for parental judgement or an ecclesiastical authority.

Its browser-direct mode keeps the project out of the inference path:

- The parent chooses the inference provider, endpoint, model and API key (Anthropic Messages and OpenAI-compatible endpoints, including local ones where the browser allows).
- The browser does the retrieval, context assembly and orchestration, and sends requests straight to the chosen provider. No Formed Parents server sees prompts, keys or family context.
- Keys live in memory only: never in storage, URLs, logs or exports, and gone on reload. Family context is ephemeral unless the parent chooses to keep it locally.
- The page shows where requests go and what they contain. A failed request (for example, a provider that refuses browser requests) is reported, never silently routed through a proxy.

This is private from the project's infrastructure, not necessarily from the chosen provider, browser extensions or compromised page code. A hosted mode, if added for the subscription, needs explicit opt-in, its own privacy guarantees, server-held credentials and spending controls.

The agent reads the same versioned curriculum as the website, through `packages/curriculum`, with bounded retrieval rather than one large prompt. Its recipe, runtime and the curriculum stay separately identifiable.

## Locales and layers

**Locales.** A translation shares its unit's `id` and has its own `locale`. When a second locale is published, it gets its own URL prefix (for example `/id/` for Bahasa Indonesia), `hreflang` alternates between translations, and a sitemap per locale.

**Layers of grounding.** Formation will eventually be offered at three nested layers, each building on the one before:

1. **Secular:** philosophy, empirical research and professional guidance, for any parent.
2. **Christian:** adds Scripture, read in a broadly shared, non-denominational way.
3. **Catholic:** adds magisterial teaching, the Fathers and saints, the sacraments and the Church's liturgical life. This is the complete curriculum, and the site's identity.

The layers are nested, not parallel. A secular unit is equally part of the Christian and Catholic curricula, so there is one curriculum, not three copies. The secular and Christian offerings are narrower views of it. This keeps the Catholic curriculum whole, because nothing in it is a diluted rendering of something else, and it gives every piece of content one canonical home.

The intended mechanism, not yet built:

- Each unit declares the layer it is grounded in (a field such as `grounding: secular | christian | catholic`).
- The grounding follows from the unit's sources, and the validator enforces it: a secular unit may cite only `philosophy`, `empirical-research`, `professional-guidance` and similar records; a Christian unit may add `scripture`; only a Catholic unit may cite `magisterium` or `church-father-or-doctor`.
- Dependencies only point inward: a unit may depend on units of its own layer or an outer one, never on a more specific one, so a secular pathway never leads into material it cannot stand on. The validator enforces this too.
- Where a single topic needs different treatments, those are separate units linked by `prerequisites` (the Catholic unit builds on the secular one), not variants of one unit.

Search and readers:

- Every unit has one canonical URL. The secular and Christian offerings are entry points (their own landing pages and stage navigation, filtered by grounding) that link to canonical unit pages; they do not republish them under other URLs. No duplicate content arises, and the Catholic site stays at the root.
- Unit pages state their grounding visibly, so a reader of the secular offering knows what a page does and does not assume, and a Catholic reader knows where the specifically Catholic treatment continues.
- `hreflang` is used only for languages, never to relate layers.

Decisions to make first: the names and URL prefixes of the secular and Christian entry points, and whether section-level grounding is needed (a unit whose secular argument is followed by its Catholic completion) or whole units suffice.
