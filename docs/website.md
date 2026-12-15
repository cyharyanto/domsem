# Website: what formedparents.org serves

A pre-rendered static site (Astro), served by Cloudflare as static assets. No code runs on a server for any request. Pages work without JavaScript, except search.

## Routes

| Path | Content | Source |
|---|---|---|
| `/` | Name, tagline and principle, stages, topics, a one-line status note | `src/pages/index.astro` |
| `/stages/`, `/stages/<stage>/` | The 11 stages; each stage's focus, outline and units, with links to the earlier and next stage | `spine.yaml` |
| `/domains/`, `/domains/<domain>/` | The 13 topics and their units, in developmental order | `spine.yaml` |
| `/units/<slug>/` | A unit (see below) | `curriculum/foundations`, `curriculum/stages` |
| `/about/`, `/privacy/`, `/terms/`, `/appendices/` | Pages that are not units: background, status and declaration; privacy policy; terms of use; planned appendices | `curriculum/pages` |
| `/search/` | Full-text search | Pagefind |
| `/downloads/<edition>.md` | Generated edition, as a file download | `curriculum/editions` |
| `/u/<id>/` | Permanent link: 301 to the unit's current URL | `_redirects` |
| `/units/<slug>/diagrams/<name>.svg` | A unit's diagram as a file of its own | `curriculum/**/diagrams/` |
| `/units/<slug>/index.md` | The unit as Markdown, for agents (see below) | build |
| `/llms.txt`, `/units/index.json` | A guide for language-model agents, and an index of every unit | build |
| `/units/<previous-slug>/` | 301 to the unit's current URL, after a rename | `_redirects` |
| v0.1 URLs (`/part-ii-primary/year-01/`, `/prologue/`, `/domsem.md`, …) | 301 to the new location | `_redirects` |
| `/version.json` | Release version, commit, build time, unit count | build |
| `/sitemap.xml`, `/robots.txt` | For search engines and crawlers | build |
| anything else | 404 page | `src/pages/404.astro` |

Trailing slashes are canonical: `/units/who-made-me` redirects to `/units/who-made-me/`.

## On every page

Below the header, a notice tells readers the site is under construction: most units are an early draft, written chiefly for children, being reworked into formation for parents, with a link to "Where this stands" on the About page. It is a labelled region (`aria-label="Site status"`), kept out of the search index, and a site test checks it appears on every page. Remove it from `src/layouts/Base.astro` once the units have been reworked.

## A unit page

Laid out like a journal article: the content first, and provenance in a visible section at the end, linked from the top.

```mermaid
flowchart TD
  H["Breadcrumb, title, byline (authored units), summary"]
  RS["Status line: review status,<br/>'About this unit' (jumps to the end), 'Report a problem', Share"]
  TOC["On this page (open)"]
  CAP["Capabilities (unit-v1 units)"]
  BODY["Body, with story boxes,<br/>then Notes or References (footnotes)"]
  PATH["Pathways: before this, builds toward,<br/>related, more in this stage"]
  ABOUT["About this unit: review status explained,<br/>sources with their order of authority, citation,<br/>author, stories, stages, topics, audience, permanent link,<br/>version, last changed, history, source, licence"]
  H --> RS --> TOC --> CAP --> BODY --> PATH --> ABOUT
```

- The status line shows the review status as a badge ("Unreviewed draft", "In review" or "Editorially reviewed") directly under the title. A site test fails if it is ever inside a collapsed section.
- "About this unit" explains the status in plain words. For v0.1 units it says the text was written chiefly for children and has not yet had independent review of its sources or doctrine. Every review note states that editorial review is not ecclesiastical approval.
- "Cite this unit" gives a citation built from the unit's metadata, ready to copy. An authored unit is cited by its authors: `Haryanto, C. Y. (year). Title. Formed Parents [Unit <id>, version <release>, <review status>]. https://formedparents.org/u/<id>/`; a unit without authors, by the publication: `Formed Parents (year). Title [Unit <id>, …]. …`. The year is that of the unit's last change.
- An authored unit shows its byline under the title, and its author in the details. The structured data names the author as a `Person`.
- "Sources" lists every source the unit cites, built from its source records, each with its order of authority. A link appears only where the rights holder's terms allow it; research links through doi.org.
- References in the text read as "(AL 221)"; supporting references are numbered notes, gathered under "Notes" at the end of the body. Scripture references link to the passage at bible.usccb.org. See [curriculum.md](curriculum.md#citations-and-stories).
- A diagram is placed in the page as SVG, inside a `figure`, named by its alt text (`role="img"`), in the site's font and colours. See [curriculum.md](curriculum.md#diagrams).
- A story is set apart in a box labelled "Story" (an `aside` named "Story"). Where a unit's stories use illustrative details, the details say so under "Stories".
- "Share" opens the device's share sheet where the browser offers one (most phones), sharing the permanent link and title. Otherwise it copies the link and says "Link copied"; if copying is refused, it shows the link. The button stays hidden until its script (`/js/share.js`, served from the site, so the security policy holds) has run, so a page without JavaScript shows no dead control.
- "Report a problem" opens the "Report a problem with a unit" GitHub issue form (`.github/ISSUE_TEMPLATE/unit-problem.yml`), with the unit filled in. It asks for the kind of problem, what is wrong, and the source for the correction.
- "Last changed" is the date of the last commit to the unit's file; "history" and "source" link to it on GitHub.
- "On this page" is a native `<details>` element, open by default so readers see the article's shape at once, and left out of print. Everything else prints.

## Search

Full-text search over the body of every unit and page, run entirely in the reader's browser by [Pagefind](https://pagefind.app/). There is no search server.

```mermaid
sequenceDiagram
  participant B as Reader's browser
  participant C as Cloudflare (static files)
  B->>C: GET /search/
  B->>C: GET /pagefind/pagefind-component-ui.js
  Note over B: Reader types a query
  B->>C: GET search engine (WebAssembly) and index metadata
  B->>C: GET only the index pieces for the typed words
  Note over B: Matching and ranking run in the browser
  B->>C: GET a short fragment per result (title, excerpt, sections)
  Note over B: Results show excerpts and links to sections
```

**What is indexed.** At build time Pagefind reads each page's `data-pagefind-body`: the unit's title and text, or the page's text. It skips what is marked `data-pagefind-ignore` (the status line, "On this page", the pathways and "About this unit"), so navigation does not swamp results. Each unit's topics are recorded as a filter. Stage, topic and listing pages are not indexed. The index (about 1 MB, in `dist/pagefind/`) is split into small pieces by word; a query downloads only the pieces it needs.

**How it behaves** (measured on the current site):

| Query | Result |
|---|---|
| `Eucharist` | 9 results; the Mass and Sacraments units first, with links to the matching sections |
| `euchar` | the same 9: the last word matches as a prefix |
| `sacrament` | 12 results, including pages that say "sacraments" |
| `Holy Spirit` | 15 results |
| `conscience prayer` | 6 results: more words narrow the results |
| `eucharst` (misspelt) | 13 results, the top ones unrelated: there is no reliable typo correction |

It is keyword search: it finds words, not meanings. A parent asking "how do I explain death to a four-year-old" gets pages containing those words, not the unit that answers the question in other words. Answering questions is the agent's job, which retrieves through the curriculum graph instead (see [architecture.md](architecture.md)).

**Privacy and cost.** Queries never leave the browser. Cloudflare sees only which static index files are requested, which reveals no more than roughly which words were typed. Like every static file, the requests are free and unmetered.

**Languages.** Pagefind keeps a separate index per page language (`<html lang>`), so a translated locale gets its own index without configuration.

## Security headers

`dist/_headers` is generated by `apps/web/scripts/headers.ts` and applied by Cloudflare to every response.

- **Content-Security-Policy**, base for every path: `default-src 'none'`; scripts, styles, images, fonts and connections from the site's own origin only; no inline script or style; no framing; no form submissions; `upgrade-insecure-requests`.
- **Additions, by path,** declared on top of the base so they cannot drift from it:
  - `/search/`: `'wasm-unsafe-eval'` (Pagefind compiles WebAssembly) and `data:` images (its icons);
  - `/pagefind/*`: `'wasm-unsafe-eval'`, because Pagefind's Web Worker takes its policy from its own script's response;
  - `/units/:slug/diagrams/*`: `'unsafe-inline'` styles, so a diagram opened on its own can use its own light and dark colours. A diagram holds no script, which validation enforces.
- Also: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` denying camera, microphone and location, `Cross-Origin-Opener-Policy: same-origin`, and HSTS for a year.
- Caching: hashed assets under `/_astro/` are immutable for a year.

Curriculum Markdown cannot contain raw HTML (validation rejects it, and the renderer drops it), so content cannot add scripts either.

## Redirects

`dist/_redirects` is generated from the curriculum by `apps/web/scripts/redirects.ts`:

- `/u/<id>/` is a unit's permanent link, shown on its page for citing and sharing. It gives a **301** to the unit's current URL, so search engines index the unit's page and show its readable address. If the unit is later renamed, its old slug redirects on in turn.
- If a unit is renamed, each of its `previous_slugs` gives a **301** to the current URL, so old reading links keep working.
- Every v0.1 URL listed in a unit's or page's `legacy.paths`, the four v0.1 part pages, and `/domsem.md` give a **301** to their new location.
- Each rule is written with and without its trailing slash.

The old GitHub Pages site (`cyharyanto.github.io/domsem`) cannot send HTTP redirects. `apps/web/scripts/legacy-pages.ts` generates a page per old URL that forwards to its new address and names it as canonical (see [operations.md](operations.md#retiring-the-old-site)).

## Search engines

- Every page declares its canonical URL on `https://formedparents.org`.
- `/sitemap.xml` lists canonical pages only: the home page, stages, topics, units and pages. Each unit and page carries the full timestamp of the last commit to its source, so `lastmod` changes only when the content does.
- Unit pages carry structured data (JSON-LD): an `Article` with title, description, language, last change, licence, author and publisher, and a `BreadcrumbList`. Browsers do not execute JSON-LD, so it sits within the security policy.
- `/robots.txt` welcomes search engines and assistants that read pages on a reader's behalf, asks crawlers documented as collecting AI training data (such as GPTBot, ClaudeBot, CCBot, Google-Extended and Applebot-Extended) to stay out, and states the [Content Signals](https://blog.cloudflare.com/content-signals-policy/) `search=yes, ai-input=yes, ai-train=no`, in line with the non-commercial licence. robots.txt is a request; crawlers that ignore it are outside its reach.

## Agents

Language-model agents and other programs can read the curriculum directly:

- **`/units/<slug>/index.md`**: each unit as Markdown, starting with its title, permanent link, review status, version, last change and licence, then a "Cite as" line and the unit's text with its footnotes. The unit's HTML page points to it with `<link rel="alternate" type="text/markdown">`.
- **`/llms.txt`**: a guide in the [llms.txt](https://llmstxt.org/) format: what the site is, that every unit carries a review status, how to cite units, and links to each unit's Markdown and to the complete edition.
- **`/units/index.json`**: every unit's id, title, review status, stages, topics, audience and links.
- **`/downloads/<edition>.md`**: the complete edition in one file.

These files are sent with `X-Robots-Tag: noindex`, so search engines index the HTML pages they copy and the copies stay out of results. Whether a given AI assistant reads `llms.txt` is up to its operator.
- Each page has a title, a description (the unit's summary, or the start of its text) and Open Graph tags.

## Presentation

- **Typeface:** Nunito, a rounded typeface, self-hosted from `@fontsource-variable/nunito` (SIL Open Font License 1.1), in regular and italic, split by script so browsers load only what a page uses.
- **Light and dark** colour schemes follow the reader's system setting.
- **Print:** navigation, pathways and footer are hidden, external links are printed with their URL, and headings avoid breaking from their text.
- **Accessibility:** a skip link, visible focus outlines, landmarks and labelled navigation, one `h1` per page with ordered headings below it, `lang` on every page, and reduced motion respected. Target: WCAG 2.2 AA. No automated audit has been run yet.

## Provenance

Each page's footer and `/version.json` give the release version and the commit the site was built from (and say so if the build had uncommitted changes), so anyone can tell exactly which source is live.
