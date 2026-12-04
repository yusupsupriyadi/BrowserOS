# GoatBrowser UI slicing in FigCraft

## Summary

Design-only phase of the rebrand from BrowserOS neo to GoatBrowser: one FigCraft file with the current UI as a baseline, a stone-and-moss token set, three logo concepts, every claw-app and onboarding screen in light and dark, components, and the browser identity (names, app and extension icons). No product code changed.

## Changes

- `design/goatbrowser/goatbrowser-ui.figcraft`: pages 00 Baseline, 01 Fondasi (117 variables, Light/Dark, 9 text styles), 02 Logo, 03 Komponen (button, sidebar item, status, switch, input, dialog, data states, takeover bar), 04 light screens (17 frames), 05 dark screens, 06 Identitas browser.

## Decisions

- Screens were captured from `main` through a sandboxed claw-server with copied, sanitized data, then rebuilt with every colour bound to a variable named like its `styles.css` property.
- Logo: concept 2 (goat head) is in place as a provisional choice; the owner did not answer the checkpoint. All marks are instances of one set, "Tanda GoatBrowser" (Warna Lumut/Di ubin, Detail Penuh/Sederhana), so another concept is drawn in four variants only.
- Only display names change; `browserclaw`, the bundle id, the data folder, the extension id and the MCP name stay so profiles and agent configs keep working. Company name is left to the owner.
- Fixes found by the audit, listed on page 06 for the code phase: destructive button label uses `red-ink`, step timestamps use `ink-3` instead of `ink-4`, SiteChip's literal navy shadow becomes `shadow-pop-key`.

## Verification

- `design.audit` color.contrast (accessibility preset): 0 findings on pages 02 to 06 in Light, Dark and per-frame modes. Token pairs: 72/72 pass.
- Unbound paints left: only the Claude logo, macOS window dots, a third-party page stand-in and component-set outlines.
- Round trip: saved, reopened from disk, per-page layer/instance/text/binding counts identical.

## Limitations

- Onboarding and the takeover bar are light-only, as in code. Screens keep the code's type sizes (15 on the light page).
- File is 9.8 MB, most of it named version snapshots (about 0.9 MB each).

## Follow-up

- Owner confirms or changes the logo concept and the company name; then implement tokens, assets and names in code (separate approval).
