# Pipeline: from curriculum to outputs

`pnpm build` turns `curriculum/` into the website, its search index and the editions. Every step reads the curriculum through `packages/curriculum`; nothing downstream is edited by hand.

```mermaid
flowchart TD
  SRC["curriculum/*.md and *.yaml"]
  LOAD["Load<br/>split frontmatter, parse YAML,<br/>check each file against the schema"]
  VAL["Validate<br/>ids, graph, references, Markdown"]
  REN["Render<br/>Markdown to HTML, footnotes,<br/>unit: links, heading anchors"]
  ASTRO["Astro build<br/>HTML pages, sitemap, robots.txt,<br/>agent files, editions"]
  POST["Post-build<br/>_redirects and _headers"]
  PF["Pagefind<br/>search index"]
  TEST["Site tests"]
  DIST[("apps/web/dist")]

  SRC --> LOAD --> VAL
  VAL -->|"errors: stop"| X(["Build fails"])
  VAL --> REN --> ASTRO --> POST --> PF --> DIST --> TEST
```

## Steps

### 1. Load (`packages/curriculum/src/load.ts`)

Reads `curriculum/spine.yaml`, every unit under `foundations/`, `stages/` and `resources/`, every page under `pages/`, source records under `sources/` and editions under `editions/`. Each file's frontmatter is checked against the schemas in `schema.ts`. A file that fails is reported and skipped, so one run reports every broken file.

### 2. Validate (`packages/curriculum/src/validate.ts`)

Checks what no single file can show on its own:

- **Identity:** a unit id or slug is used once per locale; translations may share an id.
- **References:** every stage, domain, source and unit a unit names exists; a unit does not list itself.
- **Graph:** prerequisites form no cycle.
- **Old URLs:** no legacy path is claimed twice.
- **Editions:** every unit an edition names exists in its locale, once; a unit missing from every edition of its locale is a warning.
- **Markdown** (`markdown.ts`): no raw HTML, no level-1 heading, no leftover template syntax, every footnote cited and defined (including citations GFM would silently leave as text), every `unit:` link well formed and pointing to a unit that exists.

`pnpm validate` runs steps 1 and 2 alone. Any error stops the build.

### 3. Render (`packages/curriculum/src/markdown.ts`)

Markdown is parsed as CommonMark with GitHub extensions, then converted to HTML:

- `unit:2ff8ba63ea` links become the unit's current URL;
- footnotes become a numbered "References" section with back-links;
- raw HTML is dropped (validation has already rejected it);
- headings get ids, and the level-2 headings are collected for the "On this page" list;
- plain text is extracted for page descriptions.

### 4. Astro build (`apps/web`)

`apps/web/src/lib/site.ts` loads the validated curriculum once and builds a `CurriculumIndex` (`graph.ts`), which answers navigation questions: units in a stage or topic in developmental order, prerequisites (transitively), units that build on a unit, related units in both directions. Astro pre-renders every page from it. See [website.md](website.md) for what is generated.

At this step the build also records provenance: the release version from `package.json`, the checked-out commit, whether the tree had uncommitted changes, and each file's last-commit date (which needs full git history).

### 5. Post-build (`apps/web/scripts/postbuild.ts`)

- **`_redirects`**, from `redirects.ts`: permanent links `/u/<id>/`, a unit's previous slugs, and every old URL recorded in unit and page metadata. The step fails if a redirect would shadow a page that exists, which also catches a page redirecting to itself.
- **`_headers`**, from `headers.ts`: security headers, generated from one base Content-Security-Policy plus per-path additions.

### 6. Search index

`pagefind --site dist` reads the built HTML and writes the index to `dist/pagefind/`. See [website.md](website.md#search).

### Editions and agent files (`tooling/books`)

- `compileEdition` follows an edition's reading order, adds the title, version, revision and licence, nests each unit's headings under its title, renames footnotes per unit so they cannot collide, and points `unit:` links and each unit's heading at its permanent link. The site publishes it at `/downloads/<edition>.md`; `pnpm edition <id> <file>` writes it locally. The output is Pandoc-ready Markdown, the input for the PDF and EPUB editions to come.
- `unitMarkdown` writes one unit as a self-contained file: metadata, review status and citation first, then the text. The site publishes it at `/units/<slug>/index.md`.
- Both locate headings, footnotes and links with the Markdown parser and edit the source at those positions, so code, quotations and all other text stay exactly as written.

## Shared definitions

`packages/curriculum` also holds the definitions every output uses, so each exists once: the unit id pattern (`ids.ts`), URL paths (`routes.ts`), reader-facing labels, review notes and the citation format (`labels.ts`), the publication's name, address and licence (`publication.ts`), and repository facts such as the root, the checked-out revision and each file's last change (`repo.ts`). `check.ts` is the one load-then-validate pipeline used by `pnpm validate` and every build step.

## Checks

| Command | What it establishes |
|---|---|
| `pnpm validate` | The curriculum is structurally sound (steps 1 and 2). |
| `pnpm typecheck` | The TypeScript in the packages, tooling and site scripts type-checks. |
| `pnpm test` | 66 tests: every validation rule against fixtures, citations and stories, diagrams and their checks, rendering, the graph, and that the complete edition compiles with every footnote resolving. |
| `pnpm build` | Everything above the site tests, end to end. |
| `pnpm test:a11y` | Accessibility in a real browser: axe-core WCAG A and AA rules in light and dark schemes, at phone and desktop sizes, and reflow at 320 px. See [accessibility.md](accessibility.md). |
| `pnpm test:site` | 20 tests on `dist/` and the redirect rules: no Worker script, no third-party origins, no inline script or style, every internal link and anchor resolves, no words glued to links, every security policy keeps the base directives, each unit's review status is visible outside collapsed sections and its About section cites its permanent link, an authored unit's byline, sources and story box, canonical URLs, sitemap, version, search index, Cloudflare limits. |

These checks establish structure, safety and consistency. None of them can establish that a citation is accurate or a teaching faithfully stated; that is review.
