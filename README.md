# Formed Parents

**Domestic Seminary** · *Preparing parents. Forming generations.*

A lifelong Catholic formation resource, beginning before parenthood. Published at **[formedparents.org](https://formedparents.org)**.

> "Parents have the first responsibility for the education of their children in the faith, prayer, and all the virtues."
> — *Catechism of the Catholic Church* §2252

## What it is

Formed Parents prepares parents before their children need them to be prepared. The parent is the primary learner; the child is the primary beneficiary; the family is the formative environment. The child's development sets what the parent needs to learn next, from before they have a child to accompanying adult children and grandchildren.

It develops the theological understanding, moral judgement, character, intellectual competence and teaching ability needed to form children in faith, reason, virtue and Christian life. It complements parish life, sacramental preparation and existing adult formation; it does not replace them.

The direction is set out in [issue #1](https://github.com/cyharyanto/domsem/issues/1).

## Status

**Version 0.1, unreviewed draft.** The 21 units published so far are the v0.1 Domestic Seminary curriculum, written chiefly for children with guidance for parents. They are being reworked into parent-first units, with source and doctrinal review. Each unit shows its review status. Editorial review is not ecclesiastical approval.

## The curriculum spine

| Stage | Parental formation focus |
|---|---|
| Before you have a child | Vocation, anthropology, love, marriage, self-formation, moral agency, intellectual responsibility, pedagogy and stewardship |
| Expecting a child | Preparing relationships, household, care capabilities and formative environment |
| Infancy (0–12 months) | Reliable care, attachment, trust and foundations of religious experience |
| Toddlerhood (1–2) | Imitation, language, boundaries, habits and prayer |
| Early childhood (3–5) | Imagination, stories, emerging conscience and school transition |
| Early primary (6–8) | Foundational doctrine, moral responsibility and sacramental preparation |
| Later primary (9–11) | Reasoning, discipline, independence and intellectual curiosity |
| Early adolescence (12–14) | Identity, sexuality, conscience, relationships and digital culture |
| Later adolescence (15–18) | Epistemology, faith and reason, justice, vocation and responsible freedom |
| Adult children | Accompaniment, independent judgement and vocational discernment |
| Grandparenthood | Intergenerational transmission without displacing parental responsibility |

Age bands are navigation defaults, not developmental thresholds.

## Repository

| Path | Contents |
|---|---|
| `curriculum/` | The canonical curriculum: units, spine, pages, editions. See [docs/curriculum.md](docs/curriculum.md). |
| `packages/curriculum/` | Schema, validation, rendering and graph queries, shared by everything that reads the curriculum. |
| `tooling/books/` | Compiles editions in reading order. |
| `apps/web/` | The website (Astro, static) and its Cloudflare configuration. |
| `docs/` | [Architecture](docs/architecture.md) and the [content contract](docs/curriculum.md). |
| `AGENTS.md` | Rules for AI agents working here (`CLAUDE.md` links to it). |

## Working on the repository

Requires Node.js 22.19 or later (CI uses the version in `.nvmrc`) and pnpm (the version in `package.json`).

```sh
pnpm install
pnpm validate        # check the curriculum; reports every problem
pnpm typecheck
pnpm test            # curriculum and tooling tests
pnpm build           # validate, build the site into apps/web/dist, index search
pnpm test:site       # properties of the built site (run after build)
pnpm dev             # local development server
pnpm --filter @domsem/web preview          # serve dist/ through Wrangler, as Cloudflare would
pnpm edition complete-en out.md           # compile an edition to one Markdown file
```

Run `pnpm validate`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm test:site` before proposing a change. CI runs the same checks and `reuse lint`.

## Deployment

The site is static assets on Cloudflare Workers, with no Worker script, so serving it is free and unmetered. See [docs/architecture.md](docs/architecture.md#hosting-and-cost).

- Every push to `main` is deployed by `.github/workflows/deploy.yml`. It needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and the `formedparents.org` zone on that Cloudflare account.
- The deployed revision is in each page's footer and at `/version.json`.
- Old URLs of the v0.1 site are redirected. `.github/workflows/legacy-pages.yml` replaces the old GitHub Pages site with pages that forward to formedparents.org; run it once the new site is live, after setting Settings > Pages > Source to GitHub Actions.

## Contributing

- **Report a problem**: every unit has a "Report a problem" link that opens an issue naming the unit. Doctrinal and citation errors are the most valuable reports; please include the source for the correction.
- **Suggest an improvement**: [open an issue](https://github.com/cyharyanto/domsem/issues).
- **Change the text**: edit the unit in `curriculum/` and open a pull request. [docs/curriculum.md](docs/curriculum.md) describes the format.

## A note on generation

The v0.1 curriculum was developed by its authors in a dialectical partnership with a large language model. The authors set the structure, pedagogy and themes; the model was instructed to generate only what could be grounded in primary sources (the Catechism, Sacred Scripture and Church documents); and the authors reviewed the result. That draft has not yet had the source and doctrinal review that the parent-first rework includes. The model is a tool, subordinate to the Magisterium and to human judgement; errors that remain are the authors' responsibility.

## Licence

- Curriculum and other educational content (`curriculum/`): [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- Software, tooling and documentation: [AGPL-3.0-or-later](https://www.gnu.org/licenses/agpl-3.0.html).
- Third-party material keeps its own licence. Church documents and Scripture translations are referenced, not claimed.

Licensing is declared per path in `REUSE.toml`; licence texts are in `LICENSES/`.

Author: Christoforus Yoga Haryanto and contributors, 2025–2026.
