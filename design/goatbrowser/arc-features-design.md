# GoatBrowser: Arc features, extension-first

Status: approved by the owner, 2026-12-09.
Feature inventory: `design/goatbrowser/arc-feature-audit.md`.

## Intent

The owner uses Arc and wants GoatBrowser to work the way Arc does, so GoatBrowser can replace
it. The behaviour is what matters: tabs that tidy themselves, one box for every action, quick
link previews, and spaces that each feel like their own place. The look stays GoatBrowser's
own (FigCraft page 07): no Arc name, art, icons or gradients copied.

## Goals

1. **Tabs and sidebar:**
   - auto-archive of idle tabs;
   - reset a pinned tab to its pinned URL, and replace that URL;
   - rename any tab;
   - duplicate a tab; mute or unmute all tabs;
   - copy the URL with a button and Ctrl+Shift+C;
   - folder actions: expand or collapse all, new folder from the selection, copy all links as
     plain text or Markdown.
2. **Command bar:** Ctrl+T opens one box that searches open tabs, pinned items, history and
   bookmarks, opens URLs, and runs actions (new folder, mute all, switch or move to a space,
   archive, copy URL, toggle sidebar).
3. **Peek and Little Arc equivalents:**
   - A link to another site, clicked from a pinned tab or with Shift held, opens in a small
     floating preview window over the browser, with "open as tab" and close.
   - A quick-link window opens external links, for example from other apps, with "move to
     space".
4. **Space identity:**
   - a colour per space that tints the window when you switch;
   - Air Traffic Control: rules that send links from a site into a chosen space.
5. **Theme:**
   - colour per space (above);
   - a GoatBrowser dark palette;
   - a window backdrop option (Mica or Acrylic behind the sidebar and toolbar).

## Non-goals (for now, moved to the end)

- A separate login profile per space. Chromium profiles are separate windows and stores, so
  mapping spaces onto them is a large rework of window and space switching.
- Split view beyond Chromium's two panes.
- Boosts, Notes, Easels, Capture, Live Folders, sync, and the AI previews (Arc Max). These are
  listed in the audit and can be planned later.

## Anti-goals

- Anything that looks like Arc's branding or copies its assets.
- New extension permissions. They would re-prompt or disable the installed extension.
  Everything above fits the permissions claw-app already has: tabs, tabGroups, alarms,
  webNavigation, scripting, browserOS, history, bookmarks and `<all_urls>`.
- Touching the installed BrowserOS neo, its extension, or agents' MCP configs.
- Monetization of any kind (fork rule).

## Approaches considered

- **A. Extension-first (chosen by the owner).** Behaviour lives in claw-app (sidebar,
  background worker, new extension pages). The command bar and Peek are small popup windows
  placed over the current window. Chromium is patched only where an extension cannot reach:
  - Ctrl+T and Ctrl+Shift+C;
  - turning a `browseros.*` pref into the window colour;
  - the dark palette;
  - the backdrop.

  Fast to iterate: most changes ship as a claw-app version bump. All native changes go out in
  one rebuild.
- **B. Native-first.** The command bar as a top-chrome WebUI bubble, Peek as an overlay view
  inside the browser window. Closest to Arc's feel, but each step is a Chromium patch plus a
  12+ minute rebuild and reinstall.
- **Mixed.** Native command bar and Peek, extension for the rest.

A was picked. If a floating popup window does not feel right for the command bar or Peek, that
piece can move native later without changing the actions behind it.

## Decided how

- **State:**
  - Spaces stay tab groups, as today. The extension stores per-space settings (colour,
    auto-archive threshold, routing rules) in its storage next to the existing space state.
  - The archive is the existing archive list.
- **Auto-archive:**
  - A `chrome.alarms` tick checks `tab.lastAccessed` for unpinned tabs.
  - The threshold is 12 h, 24 h, 7 days, 30 days or never. The default is 12 h, Arc's default;
    this was the agent's call.
  - Pinned tabs, favorites, audible tabs and the active tab are never archived.
- **Shortcuts (owner's choice):**
  - Ctrl+T opens the command bar only. A tab appears once a URL or search is entered; Esc
    leaves no empty tab. The sidebar's "+ New Tab" opens the same bar.
  - Ctrl+Shift+C copies the page URL, except while DevTools is open and focused, where it stays
    Inspect element.
- **Command bar:**
  - An extension page in a `popup`-type window, centred over the focused browser window.
  - It closes on blur or Esc and returns focus.
  - The actions are the sidebar's existing actions module, so the sidebar and the bar share one
    code path.
- **Peek:**
  - A content script catches clicks on cross-site links when the source tab is pinned or Shift
    is held, and asks the worker to open a popup window (about 70 % of the browser window,
    centred).
  - The site loads top-level in that window, never in an iframe, because many sites refuse to
    be framed. The bar (open as tab, close) is injected into the page by a content script,
    inside a shadow root. This was the agent's call.
  - The quick-link window is the same window type, opened only for links that arrive from
    outside the browser (other apps, the OS).
- **Air Traffic Control:**
  - Rules apply only to links that arrive from outside the browser, as in Arc. A small native
    hook marks tabs opened by an OS launch, and the extension reads that mark. Typed URLs and
    in-browser clicks are never moved. This was the agent's call.
  - A matching rule opens the link in the rule's space. Without a match, the link opens in the
    quick-link window.
- **Native (one rebuild):**
  - Ctrl+T and Ctrl+Shift+C dispatch the extension's commands in GoatBrowser builds only.
  - The space colour is per window: each window shows its own space, so it shows that space's
    colour. A pref is profile-wide, so instead a new `chrome.browserOS` function sets an accent
    colour on one window. The window's colour provider feeds it to `AddGoatBrowserColorMixer`,
    and frame, toolbar and strip take a tint of it. This was the agent's call.
  - The mixer gains a dark branch.
  - A settings switch (`browseros.goat.backdrop`) turns on Chromium's glass frame.

## Left to the builder

- Exact tint rules for the space colour: how much of the colour reaches the frame versus the
  card. They must keep text contrast at 4.5:1 in light and dark.
- Layout of the command bar results and the Peek bar, in GoatBrowser's existing tokens.
- How the content script and the popup host page talk.
- Test split between `spaces.model` unit tests and live smoke tests in a test profile.

## Order of work

1. Tabs and sidebar (extension only).
2. Command bar (extension) and the Ctrl+T / Ctrl+Shift+C patch.
3. Theme: space colour pref, dark palette and backdrop (patches), plus the colour picker in the
   sidebar.
4. Peek and the quick-link window (extension).
5. Air Traffic Control (extension).

Each stage is verified in a GoatBrowser test profile, committed, and installed.

- Extension-only stages ship without a Chromium rebuild. Pack the CRX with GoatBrowser's key,
  replace `browseros_extensions/<id>.crx` in the install folder, raise `external_version` in
  `bundled_extensions.json`, and restart. The bundled loader installs any newer version.
- The native changes (shortcuts, window accent API, dark palette, backdrop, external-link
  mark) share one rebuild, done at stage 2, so later stages need no rebuild.
