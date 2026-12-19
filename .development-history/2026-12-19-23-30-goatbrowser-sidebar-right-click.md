# GoatBrowser: right-click menus in the sidebar and the purple extension icon

## Summary

Owner's request: right-clicking in the sidebar should offer the tab and space actions (pin,
edit space and the rest), and the extension still showed the old moss icon in the Extensions
menu. Shipped as claw-app 0.2.77 in a GoatBrowser rebuild that also carries `05f7e0855`
(new tab opens the app home), built for another session.

## Changes

- `components/spaces/context-menu-area.tsx`: an area owns a slot; the "…" menu inside it
  registers, so a right-click opens the same menu at the pointer. Nested areas defer through
  `defaultPrevented`; text fields keep the native menu; the menu key opens under the row.
- `sidebar-rows.tsx`: `SidebarRow` is an area; `SidebarRowMenu` is controlled, anchors to a
  virtual point when opened by right-click, and only refocuses the "…" button after a keyboard
  close.
- `SpacesSidebar.tsx`: the list is an area for the space menu (blank space, the name, rows
  without a menu).
- `tools/goatbrowser_icons.py`: also writes `claw-app/public/icon/{16,32,48,96,128}.png`.

## Decisions

- Reuse the existing "…" menus instead of a second ContextMenu tree, so items never drift.
- Version bumped to 0.2.77: the bundled extension only replaces an installed copy on a newer
  version.

## Verification

- claw-app typecheck pass, biome clean, `bun run test` 757 pass, 0 fail.
- Unpacked build in the out-dir browser (CDP, real right-clicks): tab row menu at the pointer;
  blank area and New Tab row open the space menu; "…" still anchors to the button; Duplicate
  from the right-click menu 3 → 4 tabs; menu key opens it with arrow-key focus; rename field
  keeps the native menu.
- Installed build (hash = build `5463B2984FD5`), fresh profile: extension 0.2.77.0, icon pixel
  purple; right-click works in the native sidebar; Ctrl+T and sidebar New Tab open the cockpit
  at chrome://newtab, no command bar.

## Limitations

- Favorites, the space switcher and the page area have no menus of their own; a right-click on
  a favorite opens the space menu.

## Follow-up

- none
