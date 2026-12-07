# Add Arc-like Spaces to GoatBrowser as a side panel sidebar

## Summary

The toolbar button now opens a Spaces sidebar in the browser's side panel, drawn from the FigCraft sidebar (page 07): favourites grid, the space on screen with pinned tabs and folders, New Tab, open tabs, and a foot with Archive, one icon per space and New space. A space is a Chrome tab group titled with its name; switching expands its group, collapses the other spaces and returns to the space's last tab.

## Changes

- `apps/claw-app/modules/spaces/`: types, pure model (spaces, favourites, pinned tabs, folders, archive), storage (local for state and archive, session for per-window space and last tab), tab-group layer, sidebar view, actions, and the background (adopt new tabs after 1.5 s, remember last tab, archive closed web tabs, open the panel from the toolbar button).
- `apps/claw-app/components/spaces/`: `SpacesSidebar`, `SpaceSection`, `FavoritesGrid`, `SpaceBar`, `ArchiveList`, rows and live hooks.
- `apps/claw-app/entrypoints/sidepanel/`: the side panel page; `preview-chrome.ts` is a development-only pretend browser for previewing at `/sidepanel.html`.
- `apps/claw-app/entrypoints/background.ts`: registers Spaces.

## Decisions

- Groups with other titles (an agent's `<client>/<task>` group) are never adopted, moved or collapsed; new tabs wait 1.5 s so neo can group agent tabs first.
- Nothing changes until the sidebar is opened once; deleting a space ungroups its tabs and closes nothing.
- No new permissions (uses tabs, tabGroups, sidePanel, storage, favicon already declared).
- Menus use inline groups instead of submenus: in the narrow panel a submenu covered its parent's items.

## Verification

- `bun scripts/run-bun-test.ts ./apps/claw-app ./contracts/extension-updates`: 83 files, 0 fail (30 new Spaces tests).
- `tsc --noEmit` and `biome check`: clean. `wxt build`: manifest has `side_panel`, 17 permissions as before, no preview code.
- BrowserOS Neo preview at 300 px: pin, favourite, new space, switch (groups collapse), rename with duplicate-name error, folder, icon grid, delete with confirm (tabs kept), archive restore, Ctrl+1/2, light and dark.

## Limitations

- Not tried inside the real side panel: loading this build would replace the pinned built-in neo extension (same key), which CLAUDE.md forbids.
- The browser's own vertical tab strip still needs a Chromium build; the side panel is the extension-level version.

## Follow-up

- Drag to reorder tabs, pinned items and spaces.
