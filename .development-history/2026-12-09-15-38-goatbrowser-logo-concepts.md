# GoatBrowser logo concepts, second round

## Summary

The owner asked for new GoatBrowser logo directions modelled on how existing browser icons are built: an animal, a letter, or a round mark. Three concepts were built as hand-constructed SVG (arcs and lines only), outside FigCraft.

## Changes

- `design/goatbrowser/logo-concepts/mascot.svg`, `mascot-black.svg`: front-facing goat head, white on a moss coin.
- `design/goatbrowser/logo-concepts/ribbon-g.svg`, `ribbon-g-black.svg`: a G from two ribbons; the bar ends in a horn curl.
- `design/goatbrowser/logo-concepts/curled-horns.svg`, `curled-horns-black.svg`: a round head under two spiral horns.
- `design/goatbrowser/logo-concepts/overview.png`: concept sheet with sizes, lockups and a shelf test among six browser icons.

## Decisions

- No part overlaps another, so the one-colour versions need no knockouts and have no cut tips; the head under the horns is traced with every corner filleted (r5).
- The ribbon G and the horns were scaled so they carry the same weight as peer icons at 32 px.
- Eye and ribbon-profile concepts were dropped: they read as a hide icon and a question mark.

## Verification

- Corner detector: 0 sharp corners in all six files; svg_audit 100/100 (mascot colour 99, INFO on-tile).
- Rendered at 16, 32, 48 px and at 2048 px zoom; no slivers, notches or cusps left.

## Limitations

- Concepts only: no kit, favicon set or guidelines yet. No trademark search was done.

## Follow-up

- The owner picks a direction; then build the logo kit for it.
