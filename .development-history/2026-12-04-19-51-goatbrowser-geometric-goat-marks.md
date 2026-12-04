# Geometric goat logo concepts for GoatBrowser in FigCraft

## Summary

The owner rejected concepts 7 to 9 as "slop" (lumpy shapes, cartoon eyes, a ring stuck on top) and sent references: a monoline ram in a squircle, a ram cut as negative space from a black circle, and a sheet of flat animal marks. Three new goat marks are drawn from strict geometry on a new page. Orbit panah stays in use until the owner picks one.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: new page "11 Logo geometris" with a header and Konsep A Bulan sabit (solid profile head: circle skull, straight snout, pointed beard, crescent horn from two circles at a constant gap), Konsep B Satu garis (one stroke weight; the 45-degree face line forks at the forehead into skull and a horn sweeping back) and Konsep C Planet (front goat face cut as negative space from a disc). Each in moss light, moss dark and ink, a 16 to 128 px size test in both modes, lockups and an app icon preview. Pages 00 to 10 are unchanged.

## Decisions

- Only circle arcs, straight lines at 45 or 90 degrees, one stroke weight, and gaps as negative space; no cartoon eyes (C's slit pupils were dropped because they read as a mask).
- Concepts 7 to 9 stay on page 10 untouched; deleting them is the owner's call.
- C carries a written risk: a front goat head in a circle is close to the Baphomet symbol.
- Paths simplified (Douglas-Peucker, 0.03 units): 100 to 220 points per mark.

## Verification

- Screenshots of the three frames; 16, 24, 32 and 48 px exported at 1x and enlarged 5x in light and dark. All read at 24 px; at 16 px C holds as a badge, A and B blur.
- `design.audit` color.contrast on page 11: 0 findings (as drawn, Light, Dark). Unbound paints: 0 of 217.
- Saved and reopened: all 10 pages identical; pages 00 to 10 match commit `02eb6add6`.

## Limitations

- File is 17.4 MB (was 17.3 MB).

## Follow-up

- Owner picks A, B or C (or asks for changes); the pick is swapped into the four "Tanda GoatBrowser" variants on page 06.
