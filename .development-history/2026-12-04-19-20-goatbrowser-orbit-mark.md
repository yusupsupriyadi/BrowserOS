# Use the Orbit panah mark across GoatBrowser designs

## Summary

The owner picked Konsep 5 Orbit panah from the planet concepts. It replaces the provisional goat head inside the "Tanda GoatBrowser" component set, so every screen, app icon, extension icon, tab strip and taskbar mock in the design file now shows the planet mark.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: the four variants of "Tanda GoatBrowser" (page 06) now hold one orbit-arrow vector each instead of six goat-head vectors; Penuh uses the detailed drawing, Sederhana the small-size one (wider cut and gap). Notes on page 06 and the page 10 header name the choice; the Konsep 5 title says "(dipilih)".

## Decisions

- Swapped the drawing inside the mains instead of replacing instances, so the 105 instances, their sizes and names stay as they were. Before the swap, no instance overrode the mark's contents (overrides are name and size only).
- Colour bindings unchanged: Lumut variants use `primary`, Di ubin variants `primary-foreground`; constraints scale, so resized instances scale the mark.
- Goat concepts 1 to 3 stay on page 02 as an archive.

## Verification

- Screenshots: page 06 (set, Windows and extension icons, tab strip, taskbar), window chrome, onboarding hero and Skills empty state on page 08 show the new mark.
- `design.audit` color.contrast: 0 findings on pages 03, 06, 07, 08 (Light and Dark), 09 and 10. Unbound paints unchanged: only the Claude logo and component-set outlines.
- Saved and reopened: all 9 pages identical. Layer counts dropped by exactly 5 per mark instance (6 vectors to 1); instance counts unchanged.

## Limitations

- File is 14.3 MB (was 13.6 MB): each instance stores its own copy of the 5.6 KB orbit path.

## Follow-up

- Implementation in code (extension icons, `NeoMark.tsx`, app icons) still needs separate approval.
