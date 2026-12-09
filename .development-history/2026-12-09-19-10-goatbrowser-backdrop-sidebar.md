# GoatBrowser: window backdrop, sidebar toggle, move to space, clear sidebar

## Summary

Finishes the Arc items left after stages 2-5: the Windows 11 window backdrop (Mica), a Toggle
sidebar action in the command bar, Move to space in the quick-link window, and (owner's
request) a sidebar with no background of its own so it blends with the window.

## Changes

- `chromium_patches/.../goat_browser.{h,cc}`: `BackdropEnabledForSession` (pref read once per
  run, Win11 22H2+, adds `--goat-window-backdrop`), `IsBackdropWindow` (HWND
  `kWindowTranslucent` prop), `ApplyWindowBackdrop` (DWMSBT_MAINWINDOW + dark mode),
  `ToggleSidebar` (IDC_TOGGLE_VERTICAL_TABS_COLLAPSE).
- `browser_widget.cc`: translucent normal windows when the backdrop is on; glass frame style key.
- `browser_desktop_window_tree_host_win.cc`: DWM glass over the whole translucent window.
- `ui/views/widget/widget_hwnd_utils.cc`, `ui/views/win/hwnd_message_handler.cc`: a translucent
  window created with a caption keeps its frame and stays resizable.
- `chrome_color_mixers.cc`: glass style clears every stone surface.
- `goat_spaces_strip_view.cc`: sidebar page always on a transparent base background.
- browserOS `toggleSidebar` API (idl, histogram 2023).
- claw-app: Toggle sidebar action, quick-link Move to, clear `host=strip` sidebar with darker
  muted text, Window backdrop switch in Appearance; version 0.2.75.

## Decisions

- `Widget::ShouldWindowContentsBeTransparent()` means "DWM-drawn native frame", not
  translucency; the HWND property is the reliable signal.
- Backdrop windows show pure Mica, no space tint: titlebar and sidebar overlap at the top left,
  so a tint drew twice there.
- Sidebar muted text #57524A on the clear sidebar: #686358 fell to 4.27:1 on tints.

## Verification

- claw-app suite: 94 files, 0 fail; typecheck and Biome clean on touched files.
- Smoke (fresh profile): sidebar = frame colour (#D8DDDE sky, #2D242C plum dark);
  `toggleSidebar` true and strip collapses; quick-link bar shows Move to, moving to Work closes
  the popup, files the tab in Work and switches the window; backdrop on: header, toolbar,
  sidebar, gutter one colour (#EFF4F9 light, #1A212A dark), WM_NCHITTEST right edge 11,
  corner 17, titlebar 2, same as with backdrop off.

## Limitations

- Backdrop drops the space colour; it applies after a restart.
- A forced app theme different from the browser's mode can mismatch the clear sidebar.
- Not installed yet: the release build from `1ac385d66` was stopped by the session for low
  memory (step 177/663); the installed GoatBrowser is still the 0.2.74 build. Verified on the
  out-dir build only.

## Follow-up

- Rerun `run-build2.ps1 -Sha 1ac385d66...` when memory allows, install, check the dll hash and
  extension 0.2.75.
