# The curriculum: content contract

The curriculum in `curriculum/` is the single canonical source. The website, the generated editions and the future agent all read it through `packages/curriculum`, which validates it. Nothing downstream is edited by hand.

## Layout

```text
curriculum/
  spine.yaml            stages and domains (the taxonomy units refer to)
  foundations/          units for before parenthood
    diagrams/           SVG diagrams the units beside them show
  stages/<stage>/       units filed under their first stage
  resources/            supporting units (e.g. child-facing material)
  pages/                site pages that are not units: About, Privacy, Terms, Accessibility, Appendices
  sources/              source records
  editions/             reading orders for generated books
```

File location is for people. Identity, stage and topic come from metadata, so a file can move without changing anything a reader or link depends on.

## Unit metadata

Every unit is Markdown with YAML frontmatter, validated by `packages/curriculum/src/schema.ts`.

| Field | Meaning |
|---|---|
| `id` | Permanent identifier: 10 lowercase hex characters from a secure random generator, like a short commit hash (`2ff8ba63ea`). Generate it with `pnpm new-id`, which never repeats an existing id or produces one YAML would read as a number. It implies no order, never changes once released, and is never reused. Used for the permanent link `/u/<id>/`, for cross-references (`unit:` links, prerequisites, editions) and for matching translations, which share it. |
| `slug` | The readable URL, `/units/<slug>/`, and the canonical address for search engines. Avoid changing it once published; if wording must change, use `previous_slugs`. |
| `previous_slugs` | Slugs the unit was published under before. To rename a unit, move its slug here and set a new one; the old URL redirects. Current and previous slugs are unique within a locale. |
| `title`, `summary` | Title and a one-sentence summary. |
| `locale` | BCP 47 language tag, e.g. `en`, `id`. |
| `audience` | Who the text addresses: `parent`, `child`, `adolescent`, `young-adult`, `grandparent`. |
| `contract` | `legacy-v0.1` for material carried over from the v0.1 child-facing curriculum; `unit-v1` for units that meet the parent-first contract below. |
| `stages` | Stage ids from `spine.yaml` where the unit applies. |
| `domains` | Domain ids from `spine.yaml`. |
| `prerequisites` | Unit ids a parent should have worked through first. Must not form a cycle. |
| `related` | Unit ids worth reading alongside. Shown in both directions. |
| `capabilities` | What the parent will be able to do after the unit. |
| `sources` | Ids of records in `curriculum/sources/`, in the order the unit lists them. Every listed source is cited in the body, and every cited source is listed. |
| `authors` | Ids of records in `curriculum/authors/`. The unit's argument and its first person are theirs. |
| `illustrations` | `synthetic` when the unit's stories use illustrative names and details around situations the author supplied; the page then says so. |
| `review` | `status` (`unreviewed-draft`, `in-review`, `editorially-reviewed`), optional `notes` and a `history` of review events. See [Review](#review). |
| `license` | `CC-BY-NC-4.0`. |
| `legacy` | The v0.1 label and old URL paths, which are redirected to the unit. |

### The parent-first unit contract (`unit-v1`)

A `unit-v1` unit is written for parents and must have a summary, at least one domain, at least one capability, at least one source record and an author. How its argument is built and written is described in [methodology.md](methodology.md). Its body establishes, where they apply:

1. The child's emerging developmental needs.
2. The parent's corresponding responsibilities and how to prepare ahead.
3. The knowledge, judgement, dispositions and practices the parent needs.
4. Theological, philosophical and empirical foundations, each identified as such.
5. Pedagogical application and contextual variations.
6. Optional child-facing resources.
7. Reflection, recovering missing prerequisites, and further formation.

Use the scholastic method (question, objections, *sed contra*, response, replies), critical-thinking exercises and metacognitive prompts where they serve the parent's learning. Do not impose a template where it adds nothing.

The first `unit-v1` unit, *Love that keeps growing* (`curriculum/foundations/love-that-keeps-growing.md`), is the model for those that follow. The other 21 units are `legacy-v0.1` and `unreviewed-draft`, and are being replaced by new parent-first units.

## Review

*Review*, in this project, means the independent scrutiny of a unit's sources and doctrine, recorded in its `review` metadata and shown to readers:

- `unreviewed-draft`: no independent review yet. The authors may have scrutinised the text as they wrote it, as the v0.1 methodology describes; that is authorship, recorded in the history, and leaves the status as it is.
- `in-review`: under independent source and doctrinal scrutiny.
- `editorially-reviewed`: reviewed by the editors, with the review recorded in `history`.

Editorial review is not ecclesiastical approval. Only people change a review status, and moving, reformatting or migrating a unit leaves it as it was.

## Source records

`curriculum/sources/*.yaml` holds one record per source. Units cite records by id, so a reference reads the same on the website, in the Markdown copies and in editions.

| Field | Meaning |
|---|---|
| `id`, `title` | The record's id, and the work's title as its rights holder gives it. |
| `short` | How a reference names it, in Markdown: `"*Amoris Laetitia*"`, `Shen et al. 2022`. |
| `abbrev` | A standard short form, such as `AL` or `CCC`, used once the text has introduced it: "*Amoris Laetitia* (AL)". |
| `authority` | The order of authority: `scripture`, `magisterium`, `church-father-or-doctor`, `theology`, `philosophy`, `empirical-research`, `professional-guidance`, `other`. Shown beside the source on the page. |
| `author`, `date`, `document_type`, `publisher` | Bibliographic details. |
| `container`, `volume`, `issue`, `pages`, `doi` | For articles and chapters. |
| `url` | The rights holder's own copy, given only where its terms allow linking. |
| `usage` | `quote` (public domain or openly licensed), `with-notice` (quotation within the rights holder's limits) or `paraphrase-only`. Validation rejects a `paraphrase-only` source cited inside a quotation. |
| `notice` | The notice a `with-notice` source requires wherever it is quoted. It is recorded with the source; printing it beside a quotation is planned work. |
| `read` | What the person who checked it read: `full-text`, `abstract` or `secondary`. Claims stay within it. |

## Authors

`curriculum/authors/*.yaml` holds one record per author: `id`, `name` (for the byline), `citation_name` (for citing the unit, such as `Haryanto, C. Y.`) and an optional `url`.

## Citations and stories

References are written against source records:

| Write | Reads as |
|---|---|
| `(@al 221)` | (AL 221), in the text |
| `(@al 221; @ccc 1735)` | (AL 221; CCC 1735) |
| `(@gal 6:2-5)` | (Galatians 6:2–5), linked to the passage at bible.usccb.org; listed under the `bible-web` source |
| `[@shen2022]` | a numbered note, for supporting references |
| `[cf. @fc 34]` or `(cf. @fc 34)` | a reference marked "cf." |
| `[@al 92 ?]` | a reference still to be checked: allowed in drafts, rejected by validation |

Scripture keys are the book abbreviations listed in `BOOKS` in `packages/curriculum/src/citations.ts`, such as `gen`, `1cor`, `gal` and `acts`. Footnote labels beginning `cite-` are reserved for citation notes.

A story is set apart from the argument:

```md
:::story
Clara is thirty-six, engaged, and has been offered a nursing post in another city.
:::
```

On the website it is a story box; in Markdown it is a quotation that opens with **Story**.

Validation fails on a reference to an unknown source or book, on a reference marked unverified, on a `paraphrase-only` source cited inside a quotation (a story is not a quotation), on an abbreviation used before the text introduces it, on citation syntax left unresolved, and on any mark of pending approval, such as `:::suggestion` or a `status` on a block. Drafts may carry those marks; `main` never does. Accuracy is beyond any check: whether a paraphrase keeps its source's claim is judged by the people who read the source.

## Diagrams

A diagram is an SVG file in a `diagrams/` folder beside the unit, placed in the text as an image on a line of its own:

```markdown
![A loop entered from temporary help: a permanent takeover, a drive to grow that may be lost, a load that may increase, and back to the takeover](diagrams/takeover-cycle.svg)
```

The alt text says what the diagram shows, its structure as well as its subject, for a reader who cannot see it. On the website the SVG is placed in the page, so its labels stay real text and it takes the site's font and its light and dark colours; in the Markdown copies and editions the image links to the file on the site.

How to draw one:

- Size the `viewBox` for a phone: about 360 units wide, as tall as it needs.
- Write labels as `<text>`, at a size of about 13 or more.
- Colour by class, never by a `style` attribute, using the classes the site styles: `dg-box`, `dg-box-alt`, `dg-strong` and `dg-accent` for shapes; `dg-text`, `dg-muted`, `dg-note` and `dg-on-strong` (text on a strong shape) for text; `dg-arrow` and `dg-head` for arrows and their heads.
- Give the file its own `<style>` with the same classes in light colours and in a `prefers-color-scheme: dark` block, for when it is opened on its own; the website removes that stylesheet and applies its own.
- Name each `marker` or other `id` after the file, such as `takeover-cycle-head`, so two diagrams on one page cannot clash.
- Never carry meaning in colour alone: a label or a shape says it too.

Validation fails on an image that is not an SVG under `diagrams/`, or that has no alt text, and on an SVG that lacks a `viewBox`, a `<title>` or dark colours, or that holds a script, an event handler, `foreignObject`, a reference outside itself or a `style` attribute.

## Markdown

- CommonMark with GitHub extensions (tables, footnotes). No raw HTML.
- No level-1 heading: the title comes from metadata. Start sections at `##`.
- Cite with footnotes: `text[^1]` and `[^1]: Source, locator.` Every footnote must be cited and every citation defined.
- Link to another unit by id, not by URL: `[Who Made Me?](unit:2ff8ba63ea)`. Optionally add a heading anchor: `unit:2ff8ba63ea#section`.

## Editions

`curriculum/editions/<id>.yaml` sets the reading order of a generated book. The website does not follow it. `tooling/books` compiles an edition into a single Markdown file (published at `/downloads/<id>.md`), which is also the input for the PDF and EPUB editions to come.

## Checks

`pnpm validate` reports every problem in one run. It fails on malformed metadata, duplicate ids or slugs, unknown stages, domains, sources or units, prerequisite cycles, footnotes that do not resolve, raw HTML, template syntax, broken unit links, old URLs claimed twice, and editions that name missing units. These checks establish structure only. They cannot establish that a citation is accurate or a teaching faithfully stated: that is review.
