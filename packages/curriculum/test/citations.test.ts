import { describe, expect, it } from "vitest";
import { formatSource, prepareBody, renderMarkdown, type SourceRecord } from "../src/index.ts";

const source = (fields: Partial<SourceRecord> & Pick<SourceRecord, "id" | "short">): SourceRecord => ({
  title: fields.short,
  authority: "magisterium",
  usage: "paraphrase-only",
  read: "full-text",
  ...fields,
});

const sources = new Map<string, SourceRecord>(
  [
    source({ id: "al", short: "*Amoris Laetitia*", abbrev: "AL" }),
    source({ id: "ltf", short: "*Letter to Families*" }),
    source({ id: "study", short: "Smith 2020", authority: "empirical-research", read: "abstract" }),
    source({ id: "bible-web", short: "*World English Bible*", authority: "scripture", usage: "quote" }),
  ].map((s) => [s.id, s]),
);

const prep = (body: string) => prepareBody(body, sources);

describe("citations", () => {
  it("renders in-text references with the short form once it is introduced", () => {
    const r = prep("In *Amoris Laetitia* (AL), Francis writes this (@al 221; @ltf 13).\n");
    expect(r.markdown).toContain("(AL 221; *Letter to Families* 13)");
    expect(r.cited).toEqual(["al", "ltf"]);
    expect(r.problems).toEqual([]);
  });

  it("asks for a short form to be introduced before it is used", () => {
    expect(prep("Francis writes this (@al 221).\n").problems.join()).toMatch(/introduce Amoris Laetitia \(AL\)/);
  });

  it("turns notes into numbered footnotes, keeping cf.", () => {
    const r = prep("A finding.[@study] A comparison.[cf. @ltf 14]\n");
    expect(r.markdown).toContain("A finding.[^cite-1] A comparison.[^cite-2]");
    expect(r.markdown).toContain("[^cite-1]: Smith 2020.");
    expect(r.markdown).toContain("[^cite-2]: cf. *Letter to Families* 14.");
  });

  it("links Scripture to the passage and counts it as the quoted translation", () => {
    const r = prep("Bear one another's burdens (@gal 6:2-5).\n");
    expect(r.markdown).toContain("([Galatians 6:2–5](https://bible.usccb.org/bible/galatians/6?2))");
    expect(r.cited).toEqual(["bible-web"]);
  });

  it("rejects unknown sources, unverified references and quoting a paraphrase-only source", () => {
    const problems = prep("Text (@nope 1).[@ltf 13 ?]\n\n> Quoted words (@ltf 13).\n").problems.join("\n");
    expect(problems).toMatch(/unknown source or Bible book nope/);
    expect(problems).toMatch(/ltf 13 is marked unverified/);
    expect(problems).toMatch(/ltf may only be paraphrased/);
  });

  it("catches a bare unverified mark, unresolved syntax and reserved footnote labels", () => {
    expect(prep("Text (@ltf ?).\n").problems.join()).toMatch(/ltf is marked unverified/);
    expect(prep("Text (See @ltf 3).\n").problems.join()).toMatch(/left unresolved: "@ltf"/);
    expect(prep("Text.[^cite-1]\n\n[^cite-1]: Mine.\n").problems.join()).toMatch(/reserved/);
    expect(prep("  :::story\nText.\n").problems.join()).toMatch(/indented :::/);
    expect(prep("Text (@acts2 1).\n").problems.join()).toMatch(/unknown source or Bible book acts2/);
  });

  it("allows a reference inside a story, and ends every note with one full stop", () => {
    expect(prep(":::story\nShe read it (@ltf 13).\n:::\n").problems).toEqual([]);
    expect(prep("A finding.[@ltf 13.]\n").markdown).toContain("[^cite-1]: *Letter to Families* 13.\n");
  });

  it("lets Scripture be quoted", () => {
    expect(prep("> Bear one another's burdens (@gal 6:2).\n").problems).toEqual([]);
  });
});

describe("stories", () => {
  it("become a labelled quotation in Markdown and a story box on the page", () => {
    const r = prep("Before.\n\n:::story\nClara is thirty-six.\n\nShe has a week.\n:::\n\nAfter.\n");
    expect(r.markdown).toContain("> **Story**\n>\n> Clara is thirty-six.\n>\n> She has a week.");
    const html = renderMarkdown(r.markdown, { unitHref: () => undefined }).html;
    expect(html).toMatch(/<aside class="story" aria-label="Story">\s*<p class="story-label" aria-hidden="true">Story<\/p>/);
    expect(html).not.toContain("<blockquote");
  });

  it("leave other quotations as they are", () => {
    const html = renderMarkdown("> **Note** this.\n", { unitHref: () => undefined }).html;
    expect(html).toContain("<blockquote>");
  });

  it("fail validation while they carry a pending-approval mark, or stay open", () => {
    expect(prep(':::story{status="suggested"}\nText.\n:::\n').problems.join()).toMatch(/pending-approval mark/);
    expect(prep(":::suggestion\nText.\n:::\n").problems.join()).toMatch(/pending-approval mark/);
    expect(prep(":::story\nText.\n").problems.join()).toMatch(/never closed/);
    expect(prep(":::aside\nText.\n:::\n").problems.join()).toMatch(/unknown block/);
  });
});

describe("source entries", () => {
  it("format an article with its journal and DOI, and a document with its type and date", () => {
    expect(
      formatSource(
        source({ id: "a", short: "A", title: "A study", author: "Smith, J.", date: "2020", container: "Journal", volume: "3", issue: "4", pages: "1–9", doi: "10.1/x", authority: "empirical-research" }),
      ),
    ).toBe("Smith, J. (2020). A study. *Journal*, 3(4), 1–9. <https://doi.org/10.1/x>");
    expect(formatSource(source({ id: "b", short: "*B*", title: "B", author: "Francis", document_type: "apostolic exhortation", date: "2016-03-19" }))).toBe(
      "Francis. *B*. Apostolic exhortation, 19 March 2016.",
    );
  });
});
