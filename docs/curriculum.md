# The curriculum: content contract

The curriculum in `curriculum/` is the single canonical source. The website, the generated editions and the future agent all read it through `packages/curriculum`, which validates it. Nothing downstream is edited by hand.

## Layout

```text
curriculum/
  spine.yaml            stages and domains (the taxonomy units refer to)
  foundations/          units for before parenthood
  stages/<stage>/       units filed under their first stage
  resources/            supporting units (e.g. child-facing material)
  pages/                site pages that are not units: About, Privacy, Terms, Accessibility, Appendices
  sources/              source records (none yet)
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
| `sources` | Ids of records in `curriculum/sources/`. |
| `review` | `status` (`unreviewed-draft`, `in-review`, `editorially-reviewed`), optional `notes` and a `history` of review events. See [Review](#review). |
| `license` | `CC-BY-NC-4.0`. |
| `legacy` | The v0.1 label and old URL paths, which are redirected to the unit. |

### The parent-first unit contract (`unit-v1`)

A `unit-v1` unit is written for parents and must have a summary, at least one domain, at least one capability and at least one source record. Its body establishes, where they apply:

1. The child's emerging developmental needs.
2. The parent's corresponding responsibilities and how to prepare ahead.
3. The knowledge, judgement, dispositions and practices the parent needs.
4. Theological, philosophical and empirical foundations, each identified as such.
5. Pedagogical application and contextual variations.
6. Optional child-facing resources.
7. Reflection, recovering missing prerequisites, and further formation.

Use the scholastic method (question, objections, *sed contra*, response, replies), critical-thinking exercises and metacognitive prompts where they serve the parent's learning. Do not impose a template where it adds nothing.

All 21 current units are `legacy-v0.1` and `unreviewed-draft`. Reworking them into `unit-v1` units includes source and doctrinal scrutiny, not only restructuring.

## Review

*Review*, in this project, means the independent scrutiny of a unit's sources and doctrine, recorded in its `review` metadata and shown to readers:

- `unreviewed-draft`: no independent review yet. The authors may have scrutinised the text as they wrote it, as the v0.1 methodology describes; that is authorship, recorded in the history, and leaves the status as it is.
- `in-review`: under independent source and doctrinal scrutiny.
- `editorially-reviewed`: reviewed by the editors, with the review recorded in `history`.

Editorial review is not ecclesiastical approval. Only people change a review status, and moving, reformatting or migrating a unit leaves it as it was.

## Source records

`curriculum/sources/*.yaml` holds one record per source, with an `authority` that keeps the orders of authority apart: `scripture`, `magisterium`, `church-father-or-doctor`, `theology`, `philosophy`, `empirical-research`, `professional-guidance`, `other`. Units cite records by id. Claim-level provenance (which sentence rests on which passage, quoted or paraphrased, with what qualification) is the next step and will extend this schema.

## Markdown

- CommonMark with GitHub extensions (tables, footnotes). No raw HTML.
- No level-1 heading: the title comes from metadata. Start sections at `##`.
- Cite with footnotes: `text[^1]` and `[^1]: Source, locator.` Every footnote must be cited and every citation defined.
- Link to another unit by id, not by URL: `[Who Made Me?](unit:2ff8ba63ea)`. Optionally add a heading anchor: `unit:2ff8ba63ea#section`.

## Editions

`curriculum/editions/<id>.yaml` sets the reading order of a generated book. The website does not follow it. `tooling/books` compiles an edition into a single Markdown file (published at `/downloads/<id>.md`), which is also the input for the PDF and EPUB editions to come.

## Checks

`pnpm validate` reports every problem in one run. It fails on malformed metadata, duplicate ids or slugs, unknown stages, domains, sources or units, prerequisite cycles, footnotes that do not resolve, raw HTML, template syntax, broken unit links, old URLs claimed twice, and editions that name missing units. These checks establish structure only. They cannot establish that a citation is accurate or a teaching faithfully stated: that is review.
