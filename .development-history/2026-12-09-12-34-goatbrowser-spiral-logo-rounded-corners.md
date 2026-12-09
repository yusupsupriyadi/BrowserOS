# Round every sharp corner of the spiral-horn goat logo

## Summary

The owner liked Konsep D Tanduk spiral and asked for no sharp corners. The four corners where two edges met at a point are now tangent fillet arcs of radius 6 (on the 256 grid): the beard tip, the notch where the beard's back edge meets the throat, the point where the throat meets the disc rim at the bottom, and the crescent tip where the horn band leaves the rim on the left. The rest of the construction is unchanged.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: page "12 Logo spiral" uses the rounded master in all 23 mark vectors (160 px panels, 16 to 128 px tests, lockups, app icons); the concept description now says the corners are rounded instead of "bulan sabit runcing".

## Decisions

- Fillets are true circle arcs tangent to both edges, solved from the existing circles (line-circle and circle-circle offsets), so the mark stays geometric rather than blurred or blob-rounded.
- The final master is written as one analytic path (arcs and two straight beard edges, 25 anchors) instead of the boolean output (51 anchors).

## Verification

- Boolean build (disc minus goat with fillet patches) and the analytic path, both rendered at 512 px in FigCraft: 0 pixels differ by more than the anti-aliasing level.
- Zoomed crops (x8) of the four corners: all round.
- `svg_audit.py` on the master: 1 colour, 25 anchors, margins about 8 on every side, no issues, score 100/100.
- True-pixel exports at 16/24/32 px in moss on light and light moss on dark: same readability as before.
- `design.audit` on the page: 0 high findings, no contrast findings; per-page node counts against HEAD differ only on page 12.

## Limitations

- Still very close to the owner's reference; a trademark search is needed before public use.
- Below 24 px a simplified cut is still to be drawn.

## Follow-up

- Owner approves; then the full logo kit.
