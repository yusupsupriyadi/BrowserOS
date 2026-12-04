# Remove superseded GoatBrowser screens from FigCraft

## Summary

The owner chose the minimal design (pages 07 to 09) and asked to delete the old one. Pages "04 GoatBrowser terang" and "05 GoatBrowser gelap", the first redesign of the extension screens, are removed from the design file.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: deleted pages 04 and 05; the file now opens on page 07 Minimal · Jendela. 8 pages remain.

## Decisions

- Kept 00 Baseline (current UI, the reference the minimal screens copy their text from), 01 Fondasi (tokens), 02 Logo (the three logo concepts), 03 Komponen (Button and Switch mains, 40 instances in the file) and 06 Identitas browser (names, icons and the GoatBrowser mark set, 105 instances).
- Kept the page numbers as they were (no renumbering), so earlier notes and commit messages that name page 07, 08 and 09 stay correct.
- Kept the file's version history: the old screens stay restorable from it and from commit `33e4680fd`.

## Verification

- Dependency scan before deleting: 0 instances on other pages whose main component lived on page 04 or 05; no text on other pages refers to them.
- Per-page layer, instance, text and binding counts on the 8 remaining pages identical before deletion, after deletion and after saving and reopening from disk.
- `design.audit` color.contrast: 0 findings on page 07, page 08 (Light and Dark) and page 09.
- Screenshots of pages 07, 08 (Home, History) and 09 render with all instances resolved.

## Limitations

- File is 12.8 MB, down from 13.2 MB: the named versions still hold full snapshots that include the old pages.

## Follow-up

- Optional: trim the version history; the Item sidebar, Status, Input and Takeover bar sets on page 03 now have no instances and could go too.
