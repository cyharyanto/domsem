# Formed Parents

**Domestic Seminary** · *Preparing parents. Forming generations.*

A lifelong Catholic formation resource, beginning before parenthood. Published at **[formedparents.org](https://formedparents.org)**.

Formed Parents is the public name of the project first published as *Domestic Seminary*; `domsem` is its repository, package and deployment name.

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
| `packages/curriculum/` | Schema, validation, rendering, graph queries, and the definitions every output shares (ids, routes, labels, citation, publication identity). |
| `tooling/books/` | Compiles editions in reading order, and each unit as a self-contained Markdown file. |
| `apps/web/` | The website (Astro, static) and its Cloudflare configuration. |
| `docs/` | [Overview](docs/README.md), [architecture](docs/architecture.md), [content contract](docs/curriculum.md), [pipeline](docs/pipeline.md), [website](docs/website.md), [operations](docs/operations.md) and [accessibility](docs/accessibility.md). |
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
pnpm test:a11y       # accessibility of the built site in a headless browser (run after build)
pnpm dev             # local development server
pnpm new-id          # a new unit id
pnpm --filter @domsem/web preview          # serve dist/ through Wrangler, as Cloudflare would
pnpm edition complete-en out.md           # compile an edition to one Markdown file
pnpm screenshots --first-screen           # render key pages at phone, tablet and desktop sizes
```

Run `pnpm validate`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:site` and `pnpm test:a11y` before proposing a change. CI runs the same checks and `reuse lint`. [docs/operations.md](docs/operations.md#local-work) lists every command and its options.

## Releases and versioning

Releases follow [Semantic Versioning](https://semver.org/) and are cut by [release-please](https://github.com/googleapis/release-please) from [Conventional Commits](https://www.conventionalcommits.org/) on `main`. One version covers the repository: curriculum, site and tooling are published together.

**Public contracts.** A change is breaking if it breaks any of these:

- a unit id, or the meaning of an existing id;
- a public URL, unless it is redirected;
- the curriculum metadata schema (`packages/curriculum/src/schema.ts`), for content written to the previous version;
- the format of generated editions and other published artefacts.

**Commit types and versions:**

| Commit | Use for | Version |
|---|---|---|
| `feat:` | new units, stages or pages; new site or tooling features | minor |
| `fix:` | corrections to text, citations or doctrine; bug fixes | patch |
| `feat!:`, `fix!:` or a `BREAKING CHANGE:` footer | anything that breaks a public contract | major |
| `docs:`, `refactor:`, `test:`, `ci:`, `chore:`, `build:` | changes that do not alter what readers receive | none |

Use a scope to say what changed, such as `fix(curriculum): correct CCC reference in 2ff8ba63ea` or `feat(web): …`. Before 1.0.0, breaking changes bump the minor version. Version 1.0.0 will be cut deliberately, once the parent-first spine has representative coverage.

**Cutting a release.** Release-please keeps a release pull request open on `main` with the next version and the changelog. Merging it updates `CHANGELOG.md` and `package.json`, tags `vX.Y.Z`, publishes a GitHub release, and deploys that tag to production. Squash-merge other pull requests, so their Conventional Commit title becomes the commit on `main`.

## Deployment

The site is static assets on Cloudflare Workers, with no Worker script, so serving it is free and unmetered. See [docs/architecture.md](docs/architecture.md#hosting-and-cost).

- Production is deployed only from release tags, by `.github/workflows/deploy.yml`, which the release workflow calls. Pushing to `main` does not deploy.
- To redeploy or roll back, run the *Deploy* workflow by hand with an earlier tag.
- The workflow needs the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. The Worker is `domsem`, with the `formedparents.org` custom domain.
- The release version and commit are in each page's footer and at `/version.json`.
- Old URLs of the v0.1 site are redirected. `.github/workflows/legacy-pages.yml` replaces the old GitHub Pages site with pages that forward to formedparents.org; run it once the new site is live, after setting Settings > Pages > Source to GitHub Actions.

## Contributing

- **Report a problem**: every unit has a "Report a problem" link that opens an issue naming the unit. Doctrinal and citation errors are the most valuable reports; please include the source for the correction.
- **Suggest an improvement**: [open an issue](https://github.com/cyharyanto/domsem/issues).
- **Change the text**: edit the unit in `curriculum/` and open a pull request. [docs/curriculum.md](docs/curriculum.md) describes the format.

## A note on generation

The v0.1 curriculum was developed by its authors in a dialectical partnership with a large language model. The authors set the structure, pedagogy and themes; the model was instructed to generate only what could be grounded in primary sources (the Catechism, Sacred Scripture and Church documents); and the authors scrutinised the result. The independent review of sources and doctrine is part of the parent-first rework, and each unit shows its status. The model is a tool, subordinate to the Magisterium and to human judgement; errors that remain are the authors' responsibility.

## Licence

- Curriculum and other educational content (`curriculum/`): [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- Software, tooling and documentation: [AGPL-3.0-or-later](https://www.gnu.org/licenses/agpl-3.0.html).
- Third-party material keeps its own licence. Church documents and Scripture translations are referenced, not claimed.
- The site's typeface, [Nunito](https://github.com/googlefonts/nunito), is bundled under the [SIL Open Font License 1.1](https://openfontlicense.org/).

Licensing is declared per path in `REUSE.toml`; licence texts are in `LICENSES/`.

Author: Christoforus Yoga Haryanto and contributors, 2025–2026.
