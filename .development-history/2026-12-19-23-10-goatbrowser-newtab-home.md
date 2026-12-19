# GoatBrowser: new tab opens the app home instead of the command bar

## Summary

Owner's request: a new tab should land on the GoatBrowser app home (the cockpit), not the
command bar search. Both entry points that showed the command bar now open a plain new tab,
which claw-app's `chrome_url_overrides.newtab` turns into the cockpit.

## Changes

- `packages/browseros/chromium_patches/chrome/browser/ui/browser_actions.cc`: restored to its
  state before `4fc03688a`; Ctrl+T and the menu's New tab call `chrome::NewTab` again.
- `apps/claw-app/modules/spaces/spaces.actions.ts`: sidebar "New Tab" opens a tab in the shown
  space without trying the command bar.
- `apps/claw-app/modules/command-bar/browser-os.ts`: dropped the now unused `showCommandBar`
  wrapper. The browserOS `showCommandBar` API and `commandbar.html` stay.

## Decisions

- The command bar no longer has an entry point; it can be bound to another shortcut later.

## Verification

- claw-app `bun run typecheck`: pass; `bun test modules/spaces modules/command-bar`: 101 pass,
  0 fail; biome on both files clean.

## Limitations

- Not yet in the installed GoatBrowser: Ctrl+T needs a Chromium rebuild, and the sidebar change
  ships in the bundled claw-app CRX of that build. No live smoke test yet.

## Follow-up

- Rebuild and install GoatBrowser, then check Ctrl+T and sidebar New Tab show the cockpit.
