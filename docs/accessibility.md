# Accessibility

The site targets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA. The public statement is at [/accessibility/](https://formedparents.org/accessibility/) (`curriculum/pages/accessibility.md`); this page describes how the target is checked.

## Automated checks

| Check | What it covers |
|---|---|
| `pnpm test:a11y` | [axe-core](https://github.com/dequelabs/axe-core) rules tagged WCAG 2.0, 2.1 and 2.2, levels A and AA, in headless Chromium. Runs on one page of each template, a unit with a table, and the search page with results showing; in light and dark colour schemes; at phone (390×844) and desktop (1280×900) sizes; with every collapsed section opened. Also checks that no page scrolls sideways at 320 CSS px (reflow, SC 1.4.10). |
| `pnpm test:site` | Every page has a language, a title, one `h1` and headings that never skip a level; no inline script or style; every internal link and anchor resolves; no words glued to links. |
| CI | Runs both on every pull request. |

`pnpm test:a11y` serves `apps/web/dist` itself, so it needs only a build and a Chromium-based browser (see `apps/web/scripts/browser.ts`).

Automated checks find only part of what WCAG covers: they cannot judge whether a heading describes its section, whether link text makes sense, or whether an announcement is actually spoken.

## Manual checks

Do these before a release that changes templates, styles or interactive behaviour, and record the result in the pull request.

1. **Keyboard only**, on the home page, a stage, a unit and search:
   - Tab order follows the visual order.
   - "Skip to content" appears on focus and moves focus to the main content.
   - Every link and control can be reached and used with Tab, Enter and Space, including "On this page" and Share.
   - Focus is always visible and never hidden behind other content.
2. **Screen reader**: VoiceOver on an iPhone (most readers use phones), and one desktop pairing such as NVDA with Firefox or Chrome. Check:
   - the list of headings and landmarks reads sensibly;
   - "On this page" is announced as collapsed or expanded;
   - footnote references and their back-links make sense;
   - Share states its name and its result is spoken;
   - the search field is labelled and the number of results is announced.
3. **Zoom and reflow**: at 400% zoom of a 1280-pixel window, and on a phone at its largest text size, nothing is cut off, overlaps or needs sideways scrolling.
4. **Text spacing**: with line height 1.5, paragraph spacing 2× the font size, letter spacing 0.12em and word spacing 0.16em applied (a bookmarklet or user style sheet), no text is lost.
5. **Colour schemes**: light, dark and the operating system's high-contrast mode; focus and badges stay visible.
6. **Touch**: on a real phone, every control can be tapped without hitting its neighbour.
7. **Without JavaScript**: pages are complete and Share stays hidden; search shows its explanation.
8. **Print preview** of a unit page.

## Writing for accessibility

The rules for authors and agents are in [AGENTS.md](../AGENTS.md#make-it-usable-by-everyone).
