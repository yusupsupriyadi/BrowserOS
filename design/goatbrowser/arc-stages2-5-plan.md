# GoatBrowser Arc stages 2 to 5 implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this
> plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the approved Arc design:
- the command bar (Ctrl+T);
- copy URL (Ctrl+Shift+C);
- a colour per space, a dark palette, and a window backdrop;
- Peek and quick-link windows;
- Air Traffic Control.

**Architecture:**
- Behaviour lives in claw-app (`apps/claw-app`).
- Chromium gets one batch of goat-only patches:
  - accelerators;
  - an ExtensionPopup host for the command bar;
  - four `chrome.browserOS` functions;
  - goat prefs;
  - light, dark and accent palettes in the colour mixer;
  - routing of links that arrive from other apps.
- The extension ships as a new CRX. The browser ships through one release build and the
  installer.

**Tech Stack:** Chromium 155 views/C++, extension API IDL, WXT MV3 + React + Bun test.

**Spec:** `design/goatbrowser/arc-features-design.md` (approved 2026-12-09); stage 1 plan
`design/goatbrowser/arc-stage1-plan.md`.

## Global Constraints

- **No new extension permissions.** Searching goes through a new `browserOS` function, never
  the `search` permission.
- **Native changes sit behind `BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)`.** Patches are
  regenerated into `packages/browseros/chromium_patches` with `C:\src\goat\regen_patches.py`.
- **New API histogram values:**
  - `BROWSER_OS_SHOWCOMMANDBAR = 2019`
  - `BROWSER_OS_SEARCHORNAVIGATE = 2020`
  - `BROWSER_OS_SETWINDOWACCENT = 2021`
  - `BROWSER_OS_GETQUICKLINKWINDOWS = 2022`
- **New prefs, both profile prefs registered in `browseros_prefs.cc`:**
  - `browseros.goat.backdrop` (bool, default false)
  - `browseros.goat.link_rules` (string JSON, default `"[]"`)
- **Shortcuts (owner's choice):**
  - Ctrl+T opens the command bar in normal GoatBrowser windows. Esc leaves no tab. Other window
    types keep a plain new tab.
  - Ctrl+Shift+C copies the page URL. DevTools keeps it while focused, since its frontend
    handles the key first.
- **Contrast:** all text 4.5:1 or better on the light, dark and tinted surfaces.
- **Extension version:** claw-app 0.2.74.
- **Never touch** the installed BrowserOS neo or its extension.

## Review Focus

1. **Ctrl+T when the GoatBrowser extension is missing or disabled.** It must still open a
   normal new tab (`goat::ShowCommandBar` returns false).
2. **A space colour set while two windows show different spaces.** Each window keeps its own
   tint.
3. **A shift-click on a same-site link, or a link inside a Peek window.** It must not stack a
   second Peek. Same-site links navigate normally.
4. **A link from another app while no normal window is open.** It opens in a quick-link window
   without crashing (the creator path already handles a missing browser).
5. **An empty or malformed `browseros.goat.link_rules` value.** It routes every external link to
   the quick-link window and never crashes.

---

### Task 1: Command bar model (extension, pure)

**Files:**
- Create: `modules/command-bar/command-bar.model.ts`
- Test: `modules/command-bar/command-bar.model.test.ts`

**Interfaces:**
- Produces:
  - `type CommandItem = { id: string; kind: 'action' | 'tab' | 'pinned' | 'history' | 'bookmark' | 'search'; title: string; detail?: string; url?: string; tabId?: number; actionId?: string }`
  - `rankItems(query: string, items: readonly CommandItem[], limit = 8): CommandItem[]`. With
    an empty query, actions come first. Matching is case-insensitive over the title, then the
    URL. A prefix match ranks above a substring match. Tabs rank above pinned, history and
    bookmarks. Duplicate URLs are dropped, and the first kept wins.
  - `searchItem(query: string): CommandItem | null`, which returns the trailing
    "Search or go to …" row for a non-empty query.
- [ ] Tests: ranking order, deduplication, a prefix above a substring, the empty-query actions,
  and `searchItem('')` returning null. Run `bun test modules/command-bar`. Expected: FAIL, then
  PASS after implementing.
- [ ] Commit `feat(claw-app): rank command bar results`.

### Task 2: Command bar page and actions (extension)

**Files:**
- Create: `entrypoints/commandbar/index.html` and `main.tsx`, and
  `components/command-bar/CommandBar.tsx` (input, list, keyboard handling).
- Create: `modules/command-bar/command-bar.actions.ts`. The actions reuse `spacesActions`: new
  tab or search, new folder, mute all, unmute all, archive tab, copy link, duplicate, pin tab,
  switch to space X, and move tab to space X.
- Modify: `components/spaces/SpaceSection.tsx`. "New Tab" calls
  `chrome.browserOS.showCommandBar`, and falls back to `actions.newTab()`.
- Modify: `types/browser-os.d.ts` (or wherever `chrome.browserOS` is typed) with the four new
  functions.
- [ ] Test `command-bar.actions.test.ts`:
  - The Enter path calls `searchOrNavigate` for free text, then files the returned tab into
    the shown space.
  - Choosing a tab result activates it.
- [ ] Commit `feat(claw-app): add the command bar page`.

### Task 3: Native batch (one rebuild)

**Files:** in `C:\src\goat\src`. All are new or goat-guarded.
- Create:
  - `chrome/browser/ui/goat/goat_browser.h` and `.cc`. They declare
    `bool ShowCommandBar(BrowserWindowInterface*)`, `void MarkQuickLinkWindow(int window_id)`,
    `std::vector<int> QuickLinkWindowIds()` and
    `bool OpenExternalUrls(Profile*, const std::vector<GURL>&)`. They are added to
    `chrome/browser/ui/BUILD.gn` sources.
  - The `.cc` uses `ExtensionPopup::ShowPopup`, anchored to the location bar with the
    `TOP_CENTER` arrow. The host is
    `ExtensionViewHostFactory::CreatePopupHost(ext, ext.ResolveExtensionURL("commandbar.html"), browser)`.
- Modify:
  - `chrome/browser/ui/browser_command_controller.cc`: `IDC_NEW_TAB` calls `ShowCommandBar`
    first in goat.
  - `chrome/browser/ui/accelerator_table.cc`: goat remaps Ctrl+Shift+C to `IDC_COPY_URL`.
  - `chrome/common/extensions/api/browser_os.idl`,
    `chrome/browser/extensions/api/browser_os/browser_os_api.{h,cc}`,
    `extensions/browser/extension_function_histogram_value.h` and
    `tools/metrics/histograms/metadata/extensions/enums.xml`. These add:
    - `showCommandBar(optional long windowId)` → boolean;
    - `searchOrNavigate(DOMString text, optional long windowId)` → long tabId, which uses the
      `AutocompleteClassifier`, opens a new foreground tab, and returns -1 on failure;
    - `setWindowAccent(long windowId, DOMString color)`, where `#RRGGBB` or `""` is applied
      through `Widget::SetUserColorOverride`;
    - `getQuickLinkWindows()` → long[].
  - `chrome/browser/browseros/core/browseros_prefs.{h,cc}`: the two prefs.
  - `chrome/browser/ui/color/chrome_color_mixers.cc`:
    - The goat mixer gets a dark palette (the stone set in dark).
    - When `key.user_color` is set, frame, toolbar and strip surfaces blend 14 % (light) or
      18 % (dark) of the accent into stone.
  - `chrome/browser/ui/startup/startup_browser_creator_impl.cc`: when the process is not
    starting, the URLs came from the command line and goat is built, call
    `goat::OpenExternalUrls`:
    - a rule match opens the tab in the last normal window, in the group titled with the
      rule's space;
    - anything else opens in a popup window at 70 % of the screen work area, marked with
      `MarkQuickLinkWindow`.
- [ ] Build `ninja -C out/Default_goatbrowser_x64 chrome`. Expected: no errors.
- [ ] Smoke test in a scratch profile with the 0.2.74 CRX:
  - Ctrl+T through `Input.dispatchKeyEvent` sent to the browser target;
  - the command bar page appears among the CDP targets;
  - `setWindowAccent` changes the captured frame colour;
  - `chrome.exe <url>` while running opens a popup window that `getQuickLinkWindows` lists.
- [ ] Regenerate the patches. Commit
  `feat(browser): command bar, copy URL, window accent and link routing for GoatBrowser`.

### Task 4: Space colours and the backdrop setting (extension)

**Files:**
- Modify: `modules/spaces/spaces.types.ts` (`Space.color?: SpaceColor`, with
  `SPACE_COLORS` presets none, moss, sky, plum, rose, amber, teal and slate in hex),
  `spaces.model.ts` (`parseSpace` keeps a valid colour), and `spaces.pinned.ts`
  (`setSpaceColor`).
- Modify: `spaces.background.ts`. `applyWindowAccents()` runs on storage changes of
  `SPACES_KEY` or `WINDOW_SPACE_KEY` and calls `chrome.browserOS.setWindowAccent` for each
  window with its space's colour, or `""`.
- Modify: the space menu, with a colour swatch radio group next to the icons.
- Modify: `screens/settings/Settings.tsx` with a "Window backdrop" switch writing
  `browseros.goat.backdrop`.
- [ ] Tests:
  - `parseSpace` drops an unknown colour;
  - `setSpaceColor`;
  - `applyWindowAccents` maps windows to colours, with a fake `browserOS`.
- [ ] Commit `feat(claw-app): give each space a window colour`.

### Task 5: Peek and quick-link bar (extension)

**Files:**
- Create: `entrypoints/peek.content.ts`, `modules/peek/peek.model.ts` (pure:
  `shouldPeek(event, linkUrl, pageUrl, context)`) and `modules/peek/peek.background.ts`
  (`registerPeek()`, which tracks Peek windows in session storage, opens them centred at 70 %
  of the source window, and handles "open as tab" and close).
- Behaviour:
  - Peek opens for a cross-site http(s) link clicked with Shift held, or from a pinned tab.
    Same-site links, links with modifiers other than Shift, and links clicked inside a Peek or
    quick-link window never open one.
  - In a Peek or quick-link window the content script injects a shadow-root bar with "Open as
    tab" and Close.
  - Esc closes a Peek.
  - "Open as tab" opens the URL in the source window (Peek) or the last focused normal window
    (quick-link), in its shown space, and closes the popup.
- [ ] Tests for `shouldPeek`: cross-site with Shift → true; same-site → false; Ctrl-click →
  false; inside a Peek → false; a pinned context without Shift → true.
- [ ] Commit `feat(claw-app): preview links in Peek windows`.

### Task 6: Air Traffic Control (extension)

**Files:**
- Create: `modules/link-rules/link-rules.model.ts` (`parseRules`, `normalizeHost`,
  `ruleFor(host, rules)`, where a rule matches the host or a subdomain) and
  `components/settings/LinkRulesSettings.tsx` (a list of host → space rows, add and remove).
- Modify: `screens/settings/Settings.tsx`. It mounts the section, and saves to extension
  storage plus `chrome.browserOS.setPref('browseros.goat.link_rules', JSON)`.
- Modify: `spaces.background.ts`. When a tab activated in a window belongs to another space's
  group, switch the window to that space.
- [ ] Tests:
  - `normalizeHost` strips the scheme, `www.` and the path;
  - `ruleFor` matches a subdomain and not a lookalike (`evilgithub.com`);
  - `parseRules` survives garbage.
- [ ] Commit `feat(claw-app): route links from other apps into spaces`.

### Task 7: Ship

- [ ] claw-app 0.2.74:
  - full tests, typecheck and Biome on the touched files;
  - build, pack, verify the CRX ID.
- [ ] Release build (`C:\src\goat\run-build2.ps1 -Sha <snapshot>`), then the installer. Verify
  the `chrome.dll` hash and that the extension is 0.2.74.
- [ ] Smoke test the installed browser over CDP 9120:
  - the command bar opens on Ctrl+T;
  - the accent follows a space colour;
  - a quick link from `chrome.exe <url>`.
- [ ] Final whole-change review (fresh reviewer), one fix pass, history report, wiki,
  commit and push.

## Backdrop note

Chromium 155 enables the glass frame on macOS only. On Windows, Mica is attached to top-level
windows already but is covered by the opaque frame. Task 3 includes a time-boxed attempt: when
`browseros.goat.backdrop` is on, frame, toolbar and strip colours get alpha in the goat mixer.
If the Windows compositor still paints them opaque, the setting ships hidden and the
limitation is reported, rather than shipping a broken window.
