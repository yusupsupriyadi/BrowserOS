# GoatBrowser Arc stage 1: tab housekeeping in the Spaces sidebar

## Summary

First stage of the Arc features (design/goatbrowser/arc-features-design.md, plan
design/goatbrowser/arc-stage1-plan.md): auto-archive of idle tabs, pinned tabs that remember
their tab, tab actions and folder actions. Shipped as claw-app 0.2.73 into the installed
GoatBrowser without a Chromium rebuild.

## Changes

- `apps/claw-app/modules/spaces/spaces.auto-archive.ts`: idle-tab rules (12 h default; active,
  audible, pinned, favourite, pin-linked, non-web and agent-group tabs are never archived).
- `spaces.background.ts`: 15-minute alarm, created only when missing; `runAutoArchive`.
- `spaces.storage.ts`: session maps for pin links and tab renames behind one write queue.
- `spaces.view.ts`, `spaces.pinned.ts`, `spaces.actions.ts`: pin links, wandered pins, back to
  pinned page, replace pinned URL, rename, duplicate, copy link, archive below, mute all, folder
  expand/collapse/copy links/move to new folder.
- `components/spaces/*`: archive setting select, tab/pinned/folder menus split into files.
- `apps/claw-app/package.json`: 0.2.73.

## Decisions

- Worked on main per repo rules; new logic in new files because model/section files were over
  the 400-line hook limit.
- "New folder from selection" became "Move to new folder" (the sidebar has no multi-select).

## Verification

- `bun test modules/spaces`: 61 pass; full claw-app suite pass; typecheck and Biome clean on
  touched files.
- Smoke test in a GoatBrowser test profile over CDP: rename, pin then navigate away and back to
  pinned page, duplicate (2 -> 3 tabs), mute/unmute all, move to new folder, collapse all,
  archive setting 12h -> 7d stored.
- Final review (fresh reviewer): one critical (alarm reset on every worker start) and three
  important findings fixed with tests first.
- Installed: `Extensions\...\0.2.73_0` present; sidebar reports 0.2.73 and the alarm.

## Limitations

- An actual auto-archive after 12 h was not observed live; covered by unit tests only.
- Clipboard content of Copy link was not confirmed in the smoke test.

## Follow-up

- Stage 2: command bar and the one Chromium rebuild (Ctrl+T, Ctrl+Shift+C, window accent, dark
  palette, backdrop, external-link mark).
