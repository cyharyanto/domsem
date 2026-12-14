---
slug: accessibility
title: "Accessibility"
locale: en
license: CC-BY-NC-4.0
---
Formed Parents aims to be usable by every parent, on any device, including with assistive technologies such as screen readers, screen magnifiers, keyboard navigation and voice control.

## Standard

The site targets the [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), level AA.

## How the site supports this

- Pages are built from standard HTML: headings in order, labelled navigation and landmarks, lists, tables with header cells, and native controls.
- A "Skip to content" link leads past the navigation on every page.
- Text and controls meet WCAG contrast ratios in both the light and dark colour schemes, which follow your device setting.
- Pages reflow to a 320-pixel-wide screen without sideways scrolling, and text can be enlarged.
- Keyboard focus is clearly visible.
- Collapsed sections use the browser's own disclosure element, which assistive technologies announce as expandable.
- The Share button announces its result ("Link copied") to screen readers.
- Movement is reduced when your device asks for reduced motion.
- Pages print cleanly.

## How it is tested

Every change to the site is checked automatically before it is published. The checks run the [axe-core](https://github.com/dequelabs/axe-core) rules for WCAG 2.0, 2.1 and 2.2 at levels A and AA on representative pages, in both colour schemes, at phone and desktop sizes, and check reflow at 320 pixels.

Automated checks find only part of what WCAG covers. Keyboard use, screen-reader announcements, zoom and reading order are checked by people, following the project's [accessibility checklist](https://github.com/cyharyanto/domsem/blob/main/docs/accessibility.md).

## Known limitations

- Search needs JavaScript. Every page remains reachable through the stage and topic listings.
- The curriculum text was written for an earlier, child-facing edition. Some units contain decorative symbols in headings, and some short label lines run together; these are being corrected as units are reworked.
- Translations into other languages are planned. When they arrive, each page will declare its language.

## Feedback

If you meet a barrier on this site, please tell us through the project's [issue tracker](https://github.com/cyharyanto/domsem/issues), describing the page, what you were trying to do and, if you like, the browser and assistive technology you use.

This statement was last reviewed in December 2026.
