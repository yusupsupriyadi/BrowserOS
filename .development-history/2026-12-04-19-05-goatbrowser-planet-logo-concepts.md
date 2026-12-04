# Planet logo concepts for GoatBrowser in FigCraft

## Summary

The owner asked for another logo direction, a planet, with three reference images (a ringed planet with a face, a planet with an orbit arrow, a planet with a swept ring). Three original concepts are drawn on a new page; nothing on the other pages changed and the current mark stays in place until the owner picks one.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: new page "10 Logo planet" with Konsep 4 Planet kambing (horns, face, ring in front), Konsep 5 Orbit panah (orbit cut through the planet, leaving as an arrow up and right) and Konsep 6 Cincin tanduk (swept ring ending in an upturned horn tip, small moon). Each in moss light, moss dark and one-colour ink, a 16 to 128 px size test in both modes, lockups with the wordmark and an app icon preview, laid out like page 02.

## Decisions

- Marks are polygons combined with boolean operations (Clipper, integer coordinates), so the gaps between ring and planet are real holes and the mark works on any background or tile. `polygon-clipping` failed on touching ellipses and was dropped.
- Every mark is centred and scaled to fill 60 of 64 units; below 32 px a simpler drawing is used (no eyes or moon, thicker ring and gap) and fitted on its own.
- Each concept keeps a link to the name (horns, "Go" arrow, horn tip), so it is not a generic planet, and none copies the references.

## Verification

- Screenshots of the three concepts at 2x, size tests checked at 16, 24 and 32 px.
- `design.audit` color.contrast: 0 findings on the new page (as drawn, Light, Dark). Unbound paints: 0 of 217.
- Saved and reopened: the new page and the 8 other pages have identical layer/instance/text/binding counts; the 8 others match commit `13702e081`.

## Limitations

- Konsep 4 is the smallest of the three at 16 px because its ring is wide.
- File is 13.6 MB (was 12.8 MB); the marks are sampled curves.

## Follow-up

- Owner picks a concept; then redraw the four variants of the "Tanda GoatBrowser" component set (page 06) so every screen and icon follows.
