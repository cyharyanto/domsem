// The curriculum's citation and story syntax, turned into standard Markdown.
//
// Authors write against source records, never hand-typed references:
//
//   (@al 221)               an in-text reference: "(AL 221)"
//   (@al 221; @ccc 1735)    several, in one pair of brackets
//   (@gal 6:2-5)            Scripture: a link to the passage
//   [@shen2022]             a numbered note, for supporting references
//   [cf. @fc 34]            "cf." marks a comparison or derivation
//   [@al 92 ?]              a reference still to be checked; fails validation
//
//   :::story                a story, set apart from the argument
//   …
//   :::
//
// Every output (website, Markdown copies, editions) reads the result of
// prepareBody, so a reference reads the same everywhere.
import type { AuthorRecord, SourceRecord } from "./schema.ts";
import type { Curriculum } from "./load.ts";

/** Books of the Bible the citation syntax knows, by citation key: display name and bible.usccb.org path. */
export const BOOKS: Record<string, { name: string; path: string }> = {
  gen: { name: "Genesis", path: "genesis" },
  exod: { name: "Exodus", path: "exodus" },
  deut: { name: "Deuteronomy", path: "deuteronomy" },
  ps: { name: "Psalm", path: "psalms" },
  prov: { name: "Proverbs", path: "proverbs" },
  sir: { name: "Sirach", path: "sirach" },
  isa: { name: "Isaiah", path: "isaiah" },
  jer: { name: "Jeremiah", path: "jeremiah" },
  matt: { name: "Matthew", path: "matthew" },
  mark: { name: "Mark", path: "mark" },
  luke: { name: "Luke", path: "luke" },
  john: { name: "John", path: "john" },
  rom: { name: "Romans", path: "romans" },
  "1cor": { name: "1 Corinthians", path: "1corinthians" },
  "2cor": { name: "2 Corinthians", path: "2corinthians" },
  gal: { name: "Galatians", path: "galatians" },
  eph: { name: "Ephesians", path: "ephesians" },
  phil: { name: "Philippians", path: "philippians" },
  col: { name: "Colossians", path: "colossians" },
  "1tim": { name: "1 Timothy", path: "1timothy" },
  heb: { name: "Hebrews", path: "hebrews" },
  jas: { name: "James", path: "james" },
  "1john": { name: "1 John", path: "1john" },
  lev: { name: "Leviticus", path: "leviticus" },
  num: { name: "Numbers", path: "numbers" },
  josh: { name: "Joshua", path: "joshua" },
  judg: { name: "Judges", path: "judges" },
  ruth: { name: "Ruth", path: "ruth" },
  "1sam": { name: "1 Samuel", path: "1samuel" },
  "2sam": { name: "2 Samuel", path: "2samuel" },
  "1kgs": { name: "1 Kings", path: "1kings" },
  "2kgs": { name: "2 Kings", path: "2kings" },
  tob: { name: "Tobit", path: "tobit" },
  job: { name: "Job", path: "job" },
  eccl: { name: "Ecclesiastes", path: "ecclesiastes" },
  wis: { name: "Wisdom", path: "wisdom" },
  lam: { name: "Lamentations", path: "lamentations" },
  ezek: { name: "Ezekiel", path: "ezekiel" },
  hos: { name: "Hosea", path: "hosea" },
  mic: { name: "Micah", path: "micah" },
  acts: { name: "Acts", path: "acts" },
  "1thess": { name: "1 Thessalonians", path: "1thessalonians" },
  "2thess": { name: "2 Thessalonians", path: "2thessalonians" },
  "2tim": { name: "2 Timothy", path: "2timothy" },
  "1pet": { name: "1 Peter", path: "1peter" },
  rev: { name: "Revelation", path: "revelation" },
};

/** The source record that Scripture quotations come from. */
export const SCRIPTURE_SOURCE = "bible-web";

const NOTE = /\[((?:cf\. )?@[\w-][^\]\n]*)\]/g;
const IN_TEXT = /\(((?:cf\. )?@[\w-][^)\n]*)\)/g;
const PART = /^(cf\. )?@([\w-]+)(?: (.+))?$/;
const UNVERIFIED = /\s*\?$/;
const FENCE = /^:::([a-z]*)(.*)$/;
/** Citation syntax that survived preparation, such as "(See @x 3)", would reach readers. */
const LEFTOVER = /(?:^|[\s(\[;])@[a-z0-9][\w-]*/gm;

export interface Prepared {
  /** Standard Markdown: notes as footnotes, references as text, stories as labelled quotations. */
  markdown: string;
  /** Source record ids, in the order they are first cited. Scripture counts as SCRIPTURE_SOURCE. */
  cited: string[];
  /** What is wrong with the syntax, for validation. Rendering proceeds regardless. */
  problems: string[];
}

/** Every fenced block and citation in a body, rewritten for publication. */
export function prepareBody(body: string, sources: ReadonlyMap<string, SourceRecord>): Prepared {
  const problems: string[] = [];
  const cited: string[] = [];
  const cite = (id: string) => {
    if (!cited.includes(id)) cited.push(id);
  };
  const lines = body.split("\n");
  if (body.includes("[^cite-")) problems.push("footnote labels beginning cite- are reserved for citation notes");
  for (const [i, line] of lines.entries()) if (/^\s+:::/.test(line)) problems.push(`indented ::: on line ${i + 1}; fences start at the line's beginning`);

  // Stories. A story is a quotation that opens with "**Story**"; the website
  // renders it as a box, and Markdown readers see a labelled quotation.
  const out: string[] = [];
  /** Output lines that belong to a story, which are quotations in form only. */
  const storyLine: boolean[] = [];
  let inStory: number | null = null;
  for (const [i, line] of lines.entries()) {
    const fence = FENCE.exec(line);
    if (fence) {
      const name = fence[1]!;
      const rest = fence[2] ?? "";
      if (inStory === null) {
        if (name === "story" && rest.trim() === "") {
          inStory = i;
          out.push("> **Story**", ">");
          storyLine.push(true, true);
        } else if (name === "suggestion" || /\bstatus=/.test(rest)) {
          problems.push(`pending-approval mark on line ${i + 1}; resolve it with the author before merging`);
          inStory = i;
          out.push("> **Story**", ">");
          storyLine.push(true, true);
        } else {
          problems.push(`unknown block ":::${name}${rest}" on line ${i + 1}; the only block is :::story`);
          out.push(line);
          storyLine.push(false);
        }
      } else if (name === "") {
        inStory = null;
      } else {
        problems.push(`block opened on line ${inStory + 1} is still open at line ${i + 1}`);
      }
      continue;
    }
    out.push(inStory === null ? line : line === "" ? ">" : `> ${line}`);
    storyLine.push(inStory !== null);
  }
  if (inStory !== null) problems.push(`block opened on line ${inStory + 1} is never closed with :::`);

  let text = out.join("\n");

  // A source with a standard abbreviation is introduced in the prose, such as
  // "*Amoris Laetitia* (AL)", before its first reference.
  const introduced = (s: SourceRecord, at: number) => !s.abbrev || text.slice(0, at).includes(`(${s.abbrev})`);

  const notes: string[] = [];
  const render = (inner: string, at: number, inQuotation: boolean): string =>
    inner
      .split(";")
      .map((raw) => {
        const unverified = UNVERIFIED.test(raw);
        const m = PART.exec(raw.replace(UNVERIFIED, "").trim());
        if (!m) {
          problems.push(`cannot read the reference "${raw.trim()}"`);
          return raw.trim();
        }
        const cf = m[1] ?? "";
        const key = m[2]!;
        const locator = m[3] ?? "";
        if (unverified) problems.push(`reference to ${key}${locator ? ` ${locator}` : ""} is marked unverified; verify it or cut it`);
        const book = BOOKS[key];
        if (book) {
          cite(SCRIPTURE_SOURCE);
          const [chapter, verses = ""] = locator.split(":");
          if (!chapter) problems.push(`Scripture reference ${key} needs a chapter`);
          const label = `${book.name} ${locator.replace(/-/g, "–")}`;
          const first = verses.split(/[-–,]/)[0];
          return `${cf}[${label}](https://bible.usccb.org/bible/${book.path}/${chapter}${first ? `?${first}` : ""})`;
        }
        const source = sources.get(key);
        if (!source) {
          problems.push(`reference to unknown source or Bible book ${key}`);
          return `${cf}${key} ${locator}`.trim();
        }
        cite(key);
        if (inQuotation && source.usage === "paraphrase-only") {
          problems.push(`${key} may only be paraphrased, but it is cited inside a quotation`);
        }
        if (!introduced(source, at)) {
          problems.push(`introduce ${source.short.replaceAll("*", "")} (${source.abbrev}) in the text before its first reference`);
        }
        const name = source.abbrev ?? source.short;
        return `${cf}${name}${locator ? ` ${locator.replace(/-/g, "–")}` : ""}`;
      })
      .join("; ");

  const quoted = (at: number) => {
    const line = text.slice(0, at).split("\n").length - 1;
    return out[line]!.startsWith(">") && !storyLine[line];
  };

  // Both forms in one pass, in reading order.
  const both = new RegExp(`${NOTE.source}|${IN_TEXT.source}`, "g");
  text = text.replace(both, (_all, note: string | undefined, inText: string | undefined, at: number) => {
    if (note !== undefined) {
      notes.push(render(note, at, false));
      return `[^cite-${notes.length}]`;
    }
    return `(${render(inText!, at, quoted(at))})`;
  });

  for (const m of text.matchAll(LEFTOVER)) problems.push(`citation syntax left unresolved: "${m[0].trim()}"; write (@key locator) or [@key locator]`);
  if (notes.length) {
    const end = (n: string) => (n.endsWith(".") ? n : `${n}.`);
    text = `${text.trimEnd()}\n\n${notes.map((n, i) => `[^cite-${i + 1}]: ${end(n)}`).join("\n")}\n`;
  }
  return { markdown: text, cited, problems };
}

/** A source as an entry in a unit's list of sources, in Markdown. */
export function formatSource(s: SourceRecord): string {
  const year = s.date?.slice(0, 4);
  const parts: string[] = [];
  if (s.container) {
    // An article: author (year). Title. *Journal* volume(issue), pages.
    parts.push(`${s.author ?? ""}${year ? ` (${year})` : ""}.`.trim());
    parts.push(`${s.title}.`);
    const where = [s.volume && `${s.volume}${s.issue ? `(${s.issue})` : ""}`, s.pages].filter(Boolean).join(", ");
    parts.push(`*${s.container}*${where ? `, ${where}` : ""}.`);
  } else {
    // A document or book: author. *Title*. Type, date. Publisher.
    if (s.author) parts.push(`${s.author}.`);
    parts.push(`*${s.title}*.`);
    const what = [s.document_type && capitalise(s.document_type), s.date && readableDate(s.date)].filter(Boolean).join(", ");
    if (what) parts.push(`${what}.`);
    if (s.publisher) parts.push(`${s.publisher}.`);
  }
  if (s.doi) parts.push(`<https://doi.org/${s.doi}>`);
  else if (s.url) parts.push(`<${s.url}>`);
  return parts.join(" ");
}

const capitalise = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function readableDate(date: string): string {
  const [y, m, d] = date.split("-");
  if (!m) return y!;
  return `${d ? `${Number(d)} ` : ""}${MONTHS[Number(m) - 1]} ${y}`;
}

const preparedFor = new WeakMap<Curriculum, ReadonlyMap<string, SourceRecord>>();
/** The curriculum's source records by id. */
export function sourcesById(c: Curriculum): ReadonlyMap<string, SourceRecord> {
  let m = preparedFor.get(c);
  if (!m) preparedFor.set(c, (m = new Map(c.sources.map((s) => [s.id, s]))));
  return m;
}

const authorsFor = new WeakMap<Curriculum, ReadonlyMap<string, AuthorRecord>>();
/** The curriculum's author records by id. */
export function authorsById(c: Curriculum): ReadonlyMap<string, AuthorRecord> {
  let m = authorsFor.get(c);
  if (!m) authorsFor.set(c, (m = new Map(c.authors.map((a) => [a.id, a]))));
  return m;
}
