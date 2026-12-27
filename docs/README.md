# Documentation

| Document | Covers |
|---|---|
| [architecture.md](architecture.md) | Why: the objective, the outcomes the system must hold, hosting cost, planned surfaces, locales and grounding layers. |
| [methodology.md](methodology.md) | How articles are reasoned, written, sourced and approved: authorship, the argument method, the ascent from natural argument to doctrine, voice, stories and citations. |
| [landscape/](landscape/) | Related reading per article: what Catholic sites, forums and secular parenting sites say on its questions. Not rendered. |
| [curriculum.md](curriculum.md) | The content contract: layout, unit metadata, Markdown rules, editions. |
| [pipeline.md](pipeline.md) | How the curriculum becomes a website and editions, and the checks on the way. |
| [website.md](website.md) | What the site serves: routes, pages, search, security headers, redirects, search engines. |
| [operations.md](operations.md) | How changes reach readers: commits, CI, releases, deployment, rollback, repository and Cloudflare settings. |

Rules for agents working in the repository are in [`AGENTS.md`](../AGENTS.md).

## The system at a glance

```mermaid
flowchart LR
  subgraph repo["Repository"]
    C["curriculum/<br/>units, spine, pages, editions"]
    P["packages/curriculum<br/>schema, validation, rendering, graph"]
    B["tooling/books<br/>edition compiler"]
    W["apps/web<br/>Astro site"]
  end

  subgraph build["Build (CI and release)"]
    V["Validate"]
    S["Static site<br/>HTML, search index,<br/>redirects, headers"]
    E["Editions<br/>Markdown (PDF, EPUB next)"]
  end

  subgraph edge["Cloudflare"]
    K["Worker 'domsem'<br/>static assets only"]
  end

  R(["Parent's browser"])
  A(["Future agent<br/>(in the browser, bring your own key)"])
  N["domsem-network<br/>(separate repository)"]

  C --> P
  P --> V
  P --> W --> S
  P --> B --> E
  E --> S
  S -->|"release tag"| K
  K -->|"formedparents.org"| R
  P -.->|"curriculum bundle (planned)"| A
  N -.->|"links to public pages"| K
```

The parents network (`domsem-network`) is a separate project with its own repository; nothing in this repository authenticates users or stores their data. See [architecture.md](architecture.md#this-repository-and-what-lies-outside-it).

Everything that reads the curriculum reads it through `packages/curriculum`, so the site, the editions and the future agent cannot disagree about what a unit says or how units relate.

## Repository layout

```text
curriculum/            canonical content (CC BY-NC 4.0)
  spine.yaml           stages and domains
  foundations/         units for before parenthood
  stages/<stage>/      units, filed under their first stage
  pages/               About, Appendices
  editions/            reading orders for generated books
packages/curriculum/   schema, loader, validator, renderer, graph queries
tooling/books/         edition compiler
apps/web/              Astro site, Wrangler config, post-build scripts, site tests
docs/                  these documents
.github/workflows/     CI, release, deploy, legacy redirects
LICENSES/, REUSE.toml  licensing
```
