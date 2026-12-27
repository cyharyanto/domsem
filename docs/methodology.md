# Content methodology

How Formed Parents articles are reasoned, written, sourced and approved. The rules agents follow are in [`AGENTS.md`](../AGENTS.md); this document describes the outcomes those rules refer to.

Each section names the outcome first. What follows it is one way to meet that outcome: the default we reach for, and an example among others. Material often calls for something else. Deviate where it serves the outcome better, and say why, such as in the pull request.

## What an article achieves

**Outcome.** The curriculum builds the reader's capacity to solve their own problems, rather than solving them for the reader. A parent understands something about family life well enough to act on it, and recognises where it applies beyond the case in front of them. They can trust every claim, see which order of authority it belongs to, and check it at its source.

**Outcome.** What the parent's formation needs, and the author's framing of it, set the boundaries of the curriculum. Mainstream coverage informs an article and never decides what it may treat: a question others already answer stays within scope where formation needs it. Contributors can see what others already say.

**One way to meet it.** Before an article is merged, read what comparable sources say on its questions (Catholic sites, forums, secular parenting sites), and list them in [`docs/landscape/`](landscape/), one file per article, as a bibliography of related reading: each entry a link with a one-line pointer. The list stays out of the site and out of the article's sources; any gap the reading raises goes to the author, who decides it.

## Who writes

**Outcome.** Every article carries its author's argument and intent, under the author's name. Nothing the author prohibits, and nothing contrary to the author's intent, is published under that name. The author's control over the text leaves independent intellectual challenge intact: anyone reviewing the argument can dispute it, and the author hears the dispute before deciding.

**One way to meet it.** The author directs the work: the questions, the reasoning, the conclusions and the voice. The author frames the problem first, and then picks the material that suits it; sources serve that framing, and a search made before the framing tends to return generic passages that bend the problem toward themselves. The substance of every article comes from what the author gives, such as their own modules, notes and observations, rendered faithfully into the article's shape; where the author has given nothing, the draft leaves a marked gap. An agent may suggest the shape: structure, wording, reading aids, layout. Approval of a shape is approval of the shape alone. An agent assists with dialectic, literature analysis and root-cause analysis, suggesting wording, structure, arguments and examples. The author decides, and text the author approves becomes the author's own voice.

Review by other people, described in [curriculum.md](curriculum.md#review), is a separate act from the author's approval, and editorial review is separate from ecclesiastical approval.

## Drafting with the author

**Outcome.** The article is the author's work, reaching its final shape with the least of the author's effort spent on anything but substance.

**One way to meet it.**

1. The agent asks whether the author has a draft or material.
2. Where there is a draft, the agent checks it against [the shape of an article](#the-shape-of-an-article), and tells the author what is missing and what each missing part needs to do.
3. The author fills the gaps.
4. The agent puts everything in place: copyediting, formatting, citation syntax, source verification, the build and its checks, and the audience simulation review.
5. Where there is no draft, the agent asks for the author's framing and material first. In this project's first article, an agent's own first drafts and their iterations proved weaker than work built from the author's material.

## The shape of an article

A checklist for the agent's review of a draft. Each item serves an outcome in this document, and a draft may meet it another way.

- A title and a one-sentence summary.
- **In short**: the whole argument in a paragraph.
- A story, set apart, where the author has supplied the situation it illustrates.
- The natural argument: the situation, its mechanism and root cause, and why a remedy is needed, hedged where it is the author's reasoning.
- What research shows, and where it reaches its limit.
- What Scripture says.
- How the Church developed it, with the author's own readings marked as theirs.
- Where the problem stays open: the hedged possible paths, leaning toward the true and the good, and reflective questions covering the considerations the reader must weigh.
- Questions for the week, and the question for the next time the reader sits down with others.
- Metadata: capabilities, sources, author, and whether stories are illustrative.

## How an argument is built

**Outcome.** The argument reveals the real structure of the situation, holds its distinctions precisely, and reaches a conclusion the evidence and reasoning in its own domain support.

**One way to meet it.** Reason from a domain people already understand to the one under study, and test the correspondence at every step, as the author usually does:

```mermaid
flowchart TD
  O["Establish the target ontology<br/>What exists in the domain?"]
  A["Identify a candidate analogue<br/>Where have comparable relationships been studied?"]
  M["Map structural correspondences<br/>Entities, functions, constraints, relationships"]
  I["Identify transferable invariants<br/>What holds across both domains?"]
  D["Test disanalogies<br/>Where do mechanisms or premises diverge?"]
  H["Derive a hypothesis<br/>What new understanding becomes possible?"]
  V["Verify independently<br/>Does the target domain support it?"]
  O --> A --> M --> I --> D --> H --> V
  D -.->|"analogue fails"| A
```

Some disciplines that keep such an argument honest:

- **Keep the entities distinct.** Love, capability, virtue, habit, responsibility and relationship interact, and each is named for what it is. An analogy that fits capabilities may fit love itself only with further argument.
- **Map relationships and functions.** Phenomena are decomposed, and component is compared with component.
- **Let the analogy reveal structure and the target domain decide.** The analogy suggests where to look; evidence and argument in the target domain settle what is true.
- **Ask where it stops working.** Check whether the explanation has reversed cause and effect, which mechanisms it has left out, and which cases are counterexamples rather than exceptions.
- **Distinguish what explains from what justifies.** A circumstance that explains a decision at one point in life may leave the same arrangement unjustified years later.
- **Carry the knowledge across.** Knowledge becomes more valuable when a reader can recognise where else it applies.

## How an article ascends

**Outcome.** A reader who does not yet share the faith can follow the argument from its start, and a reader arrives at the Church's teaching already holding what they need to understand it. Each claim is established within its own order of authority: philosophy argues, research evidences, Scripture witnesses, and the Magisterium teaches.

**One way to meet it.** Climb in four movements, joined in flowing prose:

1. **The natural argument.** A real situation, its mechanism and its root cause, argued from reason and common experience, showing why a remedy is needed.
2. **What research shows, and where it reaches its limit.** Empirical findings that test the mechanism confirm, qualify or complicate it. Findings that are only adjacent to it give context, and the article says that they leave the mechanism itself untested. Research describes what happens and under which conditions; it leaves open what the good is and why a person is bound to it, and the article lets that limit show.
3. **What Scripture says.** The article goes deeper, into the biblical witness on the same question, as a natural next step ("Let's go deeper and see what the Bible says", or a variation).
4. **How the Church developed it.** How that witness has been developed into the Church's theological argument and doctrine, with its scope and degree of authority.

Throughout, the reader can see the analysis at work and how it reaches their own life. Where the argument carries a teaching or a text beyond what it says, the author says so in their own voice, such as "I extend that teaching to…" or "In this context, I interpret it as…", and the citation marks only what the source itself says.

## Reading aids

**Outcome.** A parent reading on a phone can grasp the argument quickly, find their way through it, and take something into their week. Having read an article, a reader has a sense of the considerations their own situation asks them to weigh, such as the wishes of each person involved, their own needs, safety, the help actually available, urgency and the pressures on them.

**Some ways to meet it.**

- **In short.** An opening paragraph that states the whole argument.
- **Headings** that name what each section holds.
- **Tables** for mappings and multi-part distinctions.
- **Diagrams** for a cycle, a chain or a branching structure that prose makes the reader hold in their head, drawn from the author's own material, such as the diagrams in their modules. See [curriculum.md](curriculum.md#diagrams).
- **A concrete case** that makes a hidden distinction visible, and a deliberate analogy that lets readers check their understanding.
- **Questions for the week**, and a question for the next time the reader sits down with their spouse: what did we try, what did we leave, and what did we learn from both?
- **Open questions** in the author's own words, where the author has them.
- **Reflective questions where the problem stays open.** Where the author's material leaves a problem unresolved, the article hands it to the reader as questions instead of an answer, in the manner of Socratic questioning, an Ignatian examination or a disputatio with its *respondeo* left to the reader: read this passage; set it against the common sense you already hold; notice what is urging or pressing you; decide what you will do next, and why. The possible paths are hedged but never neutral: they lean toward what is true, what is good, and what most likely fits the situation, while the choice stays the reader's.

## Voice and style

**Outcome.** The text reads as the author's own: clear, direct, and respectful of the reader's intelligence.

**One way to meet it.**

- **First person.** "I" is the named author. Citations mark teaching and evidence; the rest is the author's reasoning.
- **Affirmative.** State what is. Negation carries prohibitions, constraints and express negations; absence is left out or stated as absence. Quotations keep their own wording.
- **Trust the reader.** Sentences carry argument; headings and the opening summary do the signposting.
- **Plain register for parents.** Precise enough for a theologian to check, written for a parent to use.
- **Hedged where unverified.** "May" and "is designed to" for what has not been established; plain statement for what has.

## Stories and illustrations

**Outcome.** Stories make a mechanism intelligible and stay faithful to what the author observed. Readers know them as illustration; evidence comes from research and argument. No real family is identifiable.

**One way to meet it.**

- The phenomenon, meaning what happened, its mechanism, its outcome and its lesson, comes from the author.
- An agent invents illustrative details only when the author directs it, to illustrate a phenomenon the author has named, and the author decides every detail.
- When the author has supplied nothing, the agent asks first: who, what, when, where, why and how at minimum; then the place of the story in the argument's flow; then the intended framing and its effect on the reader.
- Each story is set apart from the argument, such as in a story box, so a reader sees at once where illustration ends and the argument resumes. The box is also a reading aid: a reader can skim the argument or linger in the story.
- An article with illustrative stories carries one standard line saying so.
- Marks of pending approval, such as a "suggested" tag on a story or a suggestion block, belong to drafts before `main`. Content on `main` carries the author's approved text alone: each mark is resolved by approving, rewriting or cutting what it marks.

## Sources and citations

**Outcome.** Every use of another's text is lawful and honestly attributed, every claim traces to a passage the writer has read, and a reader can reach the source.

**One way to meet it.**

- **Stand on the article's own argument and sources.** The author's earlier writing and talks stay outside the citations; the first person already marks the author's reasoning.
- **Bring found sources to the author.** A source the author has not supplied goes to the author with what it says; the author decides whether and how it serves their argument, and an agent applies it only as directed.
- **Read before citing.** Check every citation against the passage it cites, with its locator.
- **Read the original.** Where the original text is available, read it: the document itself, the paper's full text, the verse in its chapter. Summaries, abstracts, reviews and another agent's report point to the original and stand in for it only where it is unavailable. Record what was read for each source (full text, abstract or secondary account) and claim only what that reading supports.
- **Paraphrase by default.** Quote from sources whose terms allow it, such as a public-domain Bible translation, in our case the World English Bible, Catholic edition.
- **Link to the rights holder's own copy where its terms allow linking**, and give the locator alone otherwise. In our case, Scripture links to the NABRE at bible.usccb.org, research links through doi.org, and vatican.va texts are cited by document and paragraph while permission to link is outstanding.
- **Give the full title at first mention, then a short form**, such as *Catechism of the Catholic Church* (CCC) and then CCC, or *Amoris Laetitia* (AL), *Gaudium et Spes* (GS), *Sacrosanctum Concilium* (SC) and *Apostolicam Actuositatem* (AA). Where a short form is used, it is the one the Church's documents use.
- **Let the teacher speak, and put the reference after the clause.** Write the teaching as prose with the Church, the Pope or the Council as the speaker, and give the locator in parentheses, such as "Francis calls married life a process of growth in which each spouse is God's means of helping the other mature (AL 221)." Use a note for references that support without being discussed.
- **Verify or cut before merging.** Before a pull request with new or changed content is merged, every cited source has been read and its locator checked, or the citation has been cut. A claim that carries the argument and has no source goes to the author, who decides whether it stays as their own reasoning or is cut.
- **Keep source records** with each source's order of authority, terms of use and linking terms. The citation syntax and source records are being standardised; see the open work in the issue tracker.

## Readers who use an AI assistant

**Outcome.** A reader who meets an article through an AI assistant gains the same capacity as one who reads it: questions fitted to their own situation, in place of an instant answer that may miss its context.

**One way to meet it.** The point lives in the article's own text, never in a separate instruction to machines. Articles carry their open problems as reflective questions and hedged paths, and where a reader faces a decision, the text says that they may use a chatbot to investigate further, such as finding related passages and setting out their options, while the answer remains theirs to find. A faithful summary then carries the same point. The audience simulation review checks what an assistant actually returns.

## Audience simulation review

**Outcome.** Before new or changed content reaches readers, it has been read through the eyes of the people it serves, and what they would misread, miss, stumble on or be hurt by has been found and weighed by the author.

**One way to meet it.** Before a pull request with new or changed content is merged, simulate its readers and record what each finds in the pull request. Readers worth simulating include:

- a tired parent reading on a phone, with ten minutes;
- a reader outside the faith, following the natural argument;
- a parent who sees their own family in the story, such as a migrant parent or an adult child carrying care;
- a catechist or theologian checking doctrine, the order of authority and the citations;
- a reader in distress, such as someone living with abuse, illness or grief;
- a reader who asks an AI assistant to summarise the article, or to answer their own situation from it.

For the last, the check is what the assistant gives back: questions that help the reader see their own situation, drawn from the article's reflective questions, in place of an instant answer that may miss their context.

A review or simulation checks the draft against the author's material and decisions. It finds errors, gaps and risks, and it may challenge the argument itself: its premises, framework, analogies, omissions and choice of sources, including what the author has already settled. Each substantive challenge is put to the author at its full strength and recorded in the pull request with the author's answer, whether adopted or declined. A challenge enters the article only when the author adopts it. Each simulated reader reports what they understood, where they lost the thread, what they took the article to say that it does not, and what they would do after reading. The author decides what to change. A simulation informs the author's judgement and the review that follows; it is neither of them.

