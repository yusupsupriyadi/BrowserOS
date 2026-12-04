# Minimal GoatBrowser window and screens in FigCraft

## Summary

The owner asked for a simpler, minimal GoatBrowser modelled on a vertical-tab browser reference. Design only: three new pages in the existing FigCraft file; pages 00 to 06 are untouched. Same stone-and-moss tokens, light and dark.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: page 07 Minimal · Jendela (window light, dark, sidebar closed, anatomy notes, components Chrome/Nav/Status), page 08 Minimal · Layar terang (18 frames: every claw-app screen plus onboarding and takeover bar inside the window), page 09 Minimal · Layar gelap (the 14 extension screens in a Dark-mode canvas). Named version "Minimal: jendela bertab vertikal dan layar".

## Decisions

- One surface for toolbar and sidebar (vertical tabs, pinned-site grid, space label), the page in an inset card with radius 10 and no shadow; the extension's own sidebar becomes a nav row inside the card.
- Screens keep the code's copy verbatim; cards become plain rows, statuses are icon plus word. Settings is split into a top and a scrolled frame so nothing is cut at the fold. Task detail uses a 960 px column (player plus steps).
- Control boundaries (inputs, select, toggle chips) use the `input` token (3.46:1 light, 3.58:1 dark); `border` is 1.40:1 and only separates content.
- Dropped the Sparkles glyph on the skill invite row and the fake macOS browser frame around the replay player.
- Onboarding and the takeover bar stay light-only, as in code.

## Verification

- `design.audit` color.contrast: 0 findings on page 08 (Light, 18 frames), page 08 extension screens (Dark, 14) and page 09 (Dark canvas).
- Copy of every rebuilt frame compared with page 04 text layers; screenshots checked frame by frame.
- Unbound paints on pages 07 to 09: only the Claude logo and component-set outlines.
- Round trip: saved, reopened from disk, per-page layer/instance/text/binding counts identical on all 10 pages; pages 00 to 06 identical to commit `b5b055950`.

## Limitations

- Vertical tabs are a Chromium change and need a browser build; the screens inside the card can be built in claw-app alone.
- File is now 12.6 MB (named versions are full snapshots).

## Follow-up

- Owner reviews pages 07 to 09; then plan the claw-app implementation separately.
