# GoatBrowser spiral logo: crescent fix and three variants

## Summary

The owner said the reference logo is a widely used stock mark and asked for variants that keep
its style and shape. Added FigCraft page "13 Logo spiral varian" with three variants of Konsep D,
and corrected a hairline point left on page 12 by the previous commit (4542d5763).

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`, page "12 Logo spiral": the r6 fillet at the
  crescent sat on the wrong side of the horn circle and left a 0-degree point at (39, 209). The
  join there is only a 7.8-degree kink, so it is now smoothed by an r30 arc on the coloured side.
  Every mark vector on the page was updated.
- Same file, new page "13 Logo spiral varian": Varian 1 Koin (neck closed by an r13 bowl arc that
  is tangent to the horn and the throat, so the disc stays whole), Varian 2 Kotak bulat (same goat
  in a rounded square, r56; the horn's outer circle touches the left edge at (8, 140)), Varian 3
  Garis (one constant-width stroke draws horn, brow, snout and jaw inside a ring of the same weight).
  Each has light, dark, ink and 16 to 128 px panels.

## Decisions

- Five parallel helper drafts were discarded: all had sharp corners, left the canvas or lost the
  circle. The variants were rebuilt from Konsep D's own tangent-arc construction.
- The stock reference image is not embedded in the brand file.

## Verification

- Corner detector (turn > 20 degrees, which also catches cusps): 0 on page 12's mark and all three variants.
- `svg_audit.py`: 100/100, no issues, for all three variant SVGs.
- FigCraft 256 px exports against the analytic masks: 0 pixels off by more than 0.5 per variant.
- `design.audit` on page 13: 0 high, 0 medium; 65 low findings, the same kinds page 12 already has.
- Page census against HEAD: only pages 12 and 13 differ, in nodes and in vector data.

## Limitations

- Varian 3 Garis blurs at 16 px; a simplified small-size cut would be needed.
- No trademark search was run on any variant.

## Follow-up

- Owner picks a direction; then build the logo kit for it.
