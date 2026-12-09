# Spiral-horn goat logo concept for GoatBrowser in FigCraft

## Summary

The owner shared a reference (a black ram's head with a carved spiral horn inside a white disc) and asked for a mark "as close to this as possible". One concept is drawn on a new page: the goat head is the negative space of a single disc, facing right, with a beard added so it reads as a goat. The current Orbit panah mark stays in place until the owner picks.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: new page "12 Logo spiral" with Konsep D Tanduk spiral in moss light, moss dark and ink, a 16 to 128 px size test in both modes, lockups and an app icon preview, laid out like page 11.

## Decisions

- Built from circles and lines measured off the reference, not traced: a half-circle spiral band (radii 19/34 on one centre, 39/65 on two offset centres) so both edges stay tangent where half-turns meet; head top tangent to the snout and horn circles; throat arc tangent to the snout; beard edge tangent to the snout, back edge at 60 degrees.
- Primitives were imported as SVG and combined with FigCraft booleans: master = disc minus (head + beard minus band minus eye). One closed shape plus the eye, one colour, 34 anchors.

## Verification

- Vector primitives rendered in FigCraft match the raster prototype; boolean result screenshotted on light and dark.
- `svg_audit.py` on the master: 1 colour, 34 anchors, margins 8 on every side, score 99/100.
- True-pixel exports: 32 px reads (spiral, eye, beard notch), 24 px reads, 16 px keeps only the spiral.
- `design.audit` color.contrast on the page: 0 findings, 89 nodes.

## Limitations

- Very close to the reference by request; a trademark search is needed before public use.
- Below 24 px a simplified cut (no eye or beard, thicker band) is still to be drawn.

## Follow-up

- Owner picks; then the full kit (small cut, favicon/app icon set, guidelines) and the "Tanda GoatBrowser" component set on page 06.
