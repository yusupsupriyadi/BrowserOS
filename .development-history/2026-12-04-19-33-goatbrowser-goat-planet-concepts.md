# Goat-first planet logo concepts for GoatBrowser in FigCraft

## Summary

The owner asked for a pattern that clearly shows a goat and chose "planet logo, goat clearly readable". Three more concepts are drawn on page 10 below concepts 4 to 6. The mark in use stays Orbit panah until the owner picks one of the new concepts.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: page "10 Logo planet" gains Konsep 7 Kepala bercincin (front goat head as the planet, ring across the face, ears kept in front of it), Konsep 8 Profil berorbit (goat head in profile resting on the Orbit panah trail, which leaves as an arrow) and Konsep 9 Kambing di planet (a goat standing on a small ringed planet). Each comes in moss light, moss dark and ink, with a 16 to 128 px size test in both modes, lockups and an app icon preview. The page header now says "6 konsep" and that Orbit panah stays in use.

## Decisions

- Kept the same boolean toolkit (Clipper on a 64-unit grid, real gaps, a simpler drawing below 32 px).
- Konsep 8 originally cut the orbit through the neck, which left a loose strip of neck under it and a beard that read as a fang. The bust now ends on the trail with a gap, and the beard hangs back from the chin.
- Konsep 9 legs splay in two V pairs so they stay apart at 48 px instead of fusing into a table shape.
- Paths are simplified (Douglas-Peucker, 0.03 units, under 0.1 px at 160 px): 1,000 to 2,600 points per mark became 160 to 310.

## Verification

- Screenshots of the three concept frames; 16/24/32/48 px exported at 1x and enlarged 5x to check pixels in light and dark.
- `design.audit` color.contrast on page 10: 0 findings (as drawn, Light, Dark). Unbound paints: 0 of 430.
- Saved and reopened: page 10 has 7 top frames, 513 layers, 158 texts, 430 bindings, as before saving; the 8 other pages are identical to commit `ccd7fe7a5`.

## Limitations

- At 16 px only Konsep 7 still reads as a goat; Konsep 9 is a blob there, as its description says.
- File is 17.3 MB (was 14.3 MB): 2.8 MB of that is an Autosave version FigCraft added on its own; the new concepts add about 0.2 MB.

## Follow-up

- Owner picks 7, 8 or 9, or keeps Orbit panah; a pick is swapped into the four "Tanda GoatBrowser" variants on page 06.
