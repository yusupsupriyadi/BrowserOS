# GoatBrowser Arc stage 1 (tabs and sidebar) implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development
> (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give GoatBrowser's Spaces sidebar Arc's tab housekeeping:
- auto-archive of idle tabs;
- pinned tabs that can go back to their pinned URL or take a new one;
- renaming any tab;
- tab actions: duplicate, copy link, archive tabs below, mute or unmute all;
- folder actions: expand or collapse all, move to a new folder, copy all links.

**Architecture:**
- Pure rules go in `modules/spaces/*.model.ts` / `spaces.view.ts`, tested with `bun:test`.
- Session-only facts (tab renames, which tab a pinned entry opened) go in
  `chrome.storage.session` through `spaces.storage.ts`.
- The worker (`spaces.background.ts`) runs the auto-archive alarm.
- The sidebar UI calls `spacesActions(windowId)`.
- Shipping needs no Chromium rebuild: a new CRX goes into the installed
  `browseros_extensions` folder.

**Tech Stack:** WXT 0.21 MV3 extension, React, TypeScript, Bun test, Biome, lucide-react,
claw-app dropdown-menu components.

**Spec:** `design/goatbrowser/arc-features-design.md` (stage 1, "Tabs and sidebar").
Inventory: `design/goatbrowser/arc-feature-audit.md`.

All paths below are relative to `packages/browseros-agent/apps/claw-app/` unless they start
with `design/`, `C:\` or `%`.

## Global Constraints

- **No new extension permissions.** `wxt.config.ts` `permissions` stays as it is (alarms,
  tabs, tabGroups, storage, scripting and the rest are already there).
- **Auto-archive thresholds are exactly 12 h, 24 h, 7 days, 30 days and never.** The default
  is 12 h.
- **Never auto-archived:**
  - the active tab of any window;
  - audible tabs;
  - Chrome-pinned tabs;
  - tabs showing a pinned URL of the space they are in, or a favorite's URL;
  - tabs in a group that is not a space (an agent's group);
  - tabs with no `lastAccessed`.
- **State stays `version: 1`.** New fields are optional, with defaults in `parseState`, so
  stored data from 0.2.72 still loads (additive only).
- Copy uses GoatBrowser's tone: sentence case, plain verbs ("Copy link", "Back to pinned
  page"). No Arc naming in UI text.
- Every new menu item is a `DropdownMenuItem` with a lucide icon `aria-hidden`, like the
  existing rows.
- TS files stay under 400 lines (lefthook warns). Tab-row menu items move out of
  `SpaceSection.tsx` into a new file.
- **Extension version:** `package.json` 0.2.72 → 0.2.73. The bundled loader installs only a
  newer version.

## Review Focus

1. **A window whose only other tabs are all idle.** Archiving them must leave the window open
   with its active tab. Test: `idleTabsToArchive` never returns the active tab.
2. **Storage written by 0.2.72 (no `autoArchive` field) or a garbage value.** It must load
   with `'12h'`, not reset the person's spaces. Test in Task 1.
3. **A pinned tab that navigated to another site.** It must stay under its pinned entry, not
   jump into the Today list. "Back to pinned page" restores it. Test in Task 3
   (`sidebarView` with a link map).
4. **Renaming a tab to an empty string.** It clears the rename and shows the page title again.
   Test in Task 4.
5. **Copying links of an empty folder.** It returns an empty string, and the menu item is
   disabled. Test in Task 5.

---

### Task 1: Auto-archive rules (model)

**Files:**
- Modify: `modules/spaces/spaces.types.ts`
- Modify: `modules/spaces/spaces.model.ts` (`createDefaultState`, `parseState`, new functions)
- Test: `modules/spaces/spaces.model.test.ts`

**Interfaces:**
- Produces, in `spaces.types.ts`:
  - `export const AUTO_ARCHIVE_AFTER = ['12h', '24h', '7d', '30d', 'never'] as const`
  - `export type AutoArchiveAfter = (typeof AUTO_ARCHIVE_AFTER)[number]`
  - `export const AUTO_ARCHIVE_MS: Record<Exclude<AutoArchiveAfter, 'never'>, number>`, with
    values 12·3600000, 24·3600000, 7·86400000 and 30·86400000.
  - `SpacesState.autoArchive: AutoArchiveAfter`
- Produces, in `spaces.model.ts`:
  - `setAutoArchive(state, after: AutoArchiveAfter): SpacesState`
  - `idleTabsToArchive(state: SpacesState, tabs: readonly chrome.tabs.Tab[], groups: readonly
    chrome.tabGroups.TabGroup[], now: number): number[]` returns the tab ids to close.

- [ ] **Step 1: Write the failing tests** in `spaces.model.test.ts`, `describe('auto-archive')`:
  - `parseState` of a 0.2.72-shaped object (no `autoArchive`) → `autoArchive === '12h'`, and
    spaces are kept.
  - `parseState` with `autoArchive: 'soon'` → `'12h'`.
  - `createDefaultState().autoArchive === '12h'`.
  - `setAutoArchive(state, 'never').autoArchive === 'never'`.
  - `idleTabsToArchive`, with `now = 100 * 86400000`, a space "Personal" whose group id is 7,
    and tabs:
    - id 1: grouped 7, `lastAccessed: now - 13h` → included;
    - id 2: grouped 7, `now - 11h` → excluded;
    - id 3: ungrouped (-1), `now - 13h` → included;
    - id 4: active, `now - 13h` → excluded;
    - id 5: audible → excluded;
    - id 6: `pinned: true` → excluded;
    - id 7: URL equal to a pinned entry of Personal → excluded;
    - id 8: URL equal to a favorite → excluded;
    - id 9: in group 99 titled "agent task" → excluded;
    - id 10: no `lastAccessed` → excluded.

    Expected `[1, 3]`. With `autoArchive: '24h'` the same input gives `[]`. With `'never'`,
    `[]`.
- [ ] **Step 2: Run** `bun test modules/spaces/spaces.model.test.ts`. Expected: FAIL (missing
  exports).
- [ ] **Step 3: Implement** the types and the functions above.
  - Match by `urlKey`.
  - A tab counts as in the space when `group.title === space.name` for one of
    `state.spaces`, or when it is ungrouped. The pinned check uses that space's pinned list.
    Ungrouped tabs check the pinned list of `state.lastSpaceId`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(claw-app): add auto-archive rules to Spaces` (types, model, test).

### Task 2: Auto-archive in the worker and its setting in the sidebar

**Files:**
- Modify: `modules/spaces/spaces.background.ts`
- Modify: `modules/spaces/spaces.actions.ts`
- Modify: `components/spaces/ArchiveList.tsx`
- Modify: `components/spaces/SpacesSidebar.tsx` (pass the new props)
- Test: `modules/spaces/spaces.tabs.test.ts` (reuse its `globalThis.chrome` fake, lines 39-194)

**Interfaces:**
- Consumes: `idleTabsToArchive`, `setAutoArchive`, `AUTO_ARCHIVE_AFTER` (Task 1).
- Produces:
  - `export const AUTO_ARCHIVE_ALARM = 'goat.spaces.autoArchive'`
  - `export async function runAutoArchive(now = Date.now()): Promise<number>` in
    `spaces.background.ts` returns how many tabs it closed.
  - `actions.setAutoArchive(after: AutoArchiveAfter): Promise<SpacesState>`
  - New `ArchiveList` props: `autoArchive: AutoArchiveAfter` and
    `onAutoArchiveChange: (after) => void`.

- [ ] **Step 1: Write the failing test** `runAutoArchive closes idle space tabs` in
  `spaces.tabs.test.ts`.
  - Fake `chrome.tabs.query` returns two windows' tabs; `tabGroups.query` returns their
    groups; the state is `enabled: true`.
  - Assert that `chrome.tabs.remove` is called once with the ids from `idleTabsToArchive`, and
    that the return value equals their count.
  - A second test: with `enabled: false`, `remove` is not called and the result is 0.
- [ ] **Step 2: Run** `bun test modules/spaces/spaces.tabs.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `runAutoArchive` queries `{}` tabs and `{}` groups once. It exits early when
    `!state.enabled || state.autoArchive === 'never'`, then removes the ids in one
    `chrome.tabs.remove(ids)` call. The existing `onRemoved` listener archives them, so no
    second archive path is needed.
  - In `registerSpaces`, run `chrome.alarms.create(AUTO_ARCHIVE_ALARM, { periodInMinutes: 15
    })` and add an `onAlarm` listener filtered by name.
  - In `ArchiveList`, add a labelled `<select>` ("Archive tabs after") with the options "12
    hours", "24 hours", "7 days", "30 days" and "Never", placed under the Archive heading.
- [ ] **Step 4: Run** the test file, then `bun run typecheck`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit**
  `feat(claw-app): auto-archive idle tabs on a 15-minute alarm`.

### Task 3: Pinned tabs remember their tab; back to pinned page; replace URL

**Files:**
- Modify: `modules/spaces/spaces.storage.ts`, `spaces.model.ts`, `spaces.view.ts`,
  `spaces.actions.ts`, `modules/spaces/spaces.background.ts` (clean up on remove)
- Modify: `components/spaces/SpaceSection.tsx` (`pinnedRow` menu),
  `components/spaces/use-spaces.ts` (load links)
- Test: `modules/spaces/spaces.view.test.ts`, `spaces.model.test.ts`

**Interfaces:**
- Produces:
  - In storage: `export const PINNED_TABS_KEY = 'goat.spaces.pinnedTabs'`,
    `loadPinnedTabs(): Promise<Record<string, string>>` (tab id to pinned id),
    `linkPinnedTab(tabId: number, pinnedId: string)`, `unlinkTab(tabId: number)`.
  - In the model: `replacePinnedUrl(state, spaceId, id, url: string): SpacesState`. A
    non-http(s) or unparsable URL returns `state` unchanged.
  - In the view:
    - `sidebarView(state, tabs, groups, shownSpaceId, links: Record<string, string> = {})`
    - `PinnedRowView.wandered: boolean`, true when the linked tab's `urlKey` differs from the
      pinned URL's.
  - Actions:
    - `openPinned(url, tabId?, pinnedId?)` links the tab it creates;
    - `backToPinned(tabId: number, url: string)`;
    - `replacePinnedUrl(spaceId, id, url)`.

- [ ] **Step 1: Write failing tests.**
  - The view: a pinned entry P (https://a.com) with links `{ '5': P.id }` and tab 5 on
    https://b.com → the row for P has `tab.id === 5` and `wandered === true`, and tab 5 is not
    in `view.tabs`. Without links, tab 5 is in `view.tabs`.
  - The model: `replacePinnedUrl(..., 'https://c.com/x')` updates `url`. With `'javascript:x'`
    the state is unchanged.
- [ ] **Step 2: Run** `bun test modules/spaces/spaces.view.test.ts
  modules/spaces/spaces.model.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - In `match`, a linked tab (by `links[String(tab.id)] === pinned.id`) wins before URL
    matching.
  - The worker's `onRemoved` calls `unlinkTab`.
  - The pinned row menu gets two items, shown only when `row.tab && row.wandered`:
    - "Back to pinned page" (icon `Undo2`);
    - "Pin this page here" (icon `PinIcon`), which calls `replacePinnedUrl` with the tab's URL.
- [ ] **Step 4: Run** the tests and `bun run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(claw-app): keep pinned tabs under their pin and offer back to pinned page`.

### Task 4: Tab row actions: rename, duplicate, copy link, archive tabs below, mute all

**Files:**
- Create: `components/spaces/tab-row-menu.tsx`. It holds the tab-row menu items now inline in
  `SpaceSection.tsx` `tabRow` (Pin to space, Add to favorites, Move to space) plus the new
  ones.
- Modify: `components/spaces/SpaceSection.tsx`. `tabRow` uses `<TabRowMenu>`; inline rename
  uses the existing `RenameField`; the space header menu gets "Mute all tabs" / "Unmute all
  tabs".
- Modify: `modules/spaces/spaces.storage.ts`, `spaces.view.ts`, `spaces.actions.ts`,
  `spaces.background.ts`
- Test: `modules/spaces/spaces.view.test.ts`

**Interfaces:**
- Produces:
  - In storage: `export const TAB_TITLES_KEY = 'goat.spaces.tabTitles'`,
    `loadTabTitles(): Promise<Record<string, string>>`,
    `setTabTitle(tabId: number, title: string): Promise<void>`. An empty title after
    `trim()` deletes the key. Titles are cut to 80 characters.
  - In the view: `tabLabel(tab, renamed?: string)`. `renamed` wins when it is non-empty.
  - Actions:
    - `renameTab(tabId, title)`;
    - `duplicateTab(tabId)` (`chrome.tabs.duplicate`);
    - `copyLink(url)` (`navigator.clipboard.writeText`);
    - `archiveTabsBelow(tabId, tabs: readonly Tab[])`, which closes the space's Today tabs
      listed after `tabId` in `view.tabs` order;
    - `setAllMuted(muted: boolean)`, applied to every tab in the window, as Arc does.
- [ ] **Step 1: Write failing tests.**
  - `tabLabel({ title: 'A', url: 'https://a.com' }, 'Mine') === 'Mine'`.
  - `tabLabel({ title: 'A', url: 'https://a.com' }, '') === 'A'`.
- [ ] **Step 2: Run** `bun test modules/spaces/spaces.view.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the functions above.
  - The worker's `onRemoved` deletes the tab's title.
  - Menu items and icons:
    - "Rename" (`Pencil`);
    - "Duplicate" (`Copy`);
    - "Copy link" (`Link`), disabled for non-http URLs;
    - "Archive tabs below" (`ArchiveRestore`), disabled when the tab is last;
    - "Mute all tabs" / "Unmute all tabs" (`VolumeX` / `Volume2`), the second shown when any
      tab in the window is muted.
- [ ] **Step 4: Run** the tests, `bun run typecheck` and `bunx biome check
  components/spaces modules/spaces`. Expected: PASS, and `SpaceSection.tsx` under 400 lines
  (`wc -l`).
- [ ] **Step 5: Commit**
  `feat(claw-app): rename, duplicate, copy and archive tabs from the sidebar`.

### Task 5: Folder actions

**Files:**
- Modify: `modules/spaces/spaces.model.ts`, `spaces.actions.ts`,
  `components/spaces/SpaceSection.tsx`
- Test: `modules/spaces/spaces.model.test.ts`

**Interfaces:**
- Produces, in the model:
  - `setAllFolders(state, spaceId, open: boolean): SpacesState`
  - `folderLinks(state, spaceId, folderId, format: 'plain' | 'markdown'): string`. The format
    is one line per pinned tab in list order: plain is `url`, Markdown is
    `- [title](url)`, joined with `\n`. A folder with no tabs gives `''`.
  - `moveToNewFolder(state, spaceId, pinnedId): { state: SpacesState; folderId: string }`
    builds on `addFolder` and `moveToFolder`.
- Actions: `setAllFolders(spaceId, open)`, `copyFolderLinks(spaceId, folderId, format)`,
  `moveToNewFolder(spaceId, pinnedId)`, which returns the folder id so the sidebar opens
  rename on it, as `addFolder` does.

- [ ] **Step 1: Write failing tests.**
  - Two folders, closed and open, plus `setAllFolders(..., true)` → both open.
  - `folderLinks` of a folder with tabs ("A", https://a.com) and ("B", https://b.com):
    - plain → `'https://a.com\nhttps://b.com'`;
    - Markdown → `'- [A](https://a.com)\n- [B](https://b.com)'`;
    - an empty folder → `''`.
  - `moveToNewFolder` → the pinned tab's `folderId` is the new folder's id.
- [ ] **Step 2: Run** `bun test modules/spaces/spaces.model.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The space header menu gets "Expand all folders" (`FolderOpen`) and "Collapse all folders"
    (`FolderClosed`).
  - The folder row menu gets "Copy links" (`Link`) and "Copy links as Markdown" (`FileText`),
    both disabled when the folder is empty.
  - The pinned tab menu gets "Move to new folder" (`FolderPlus`).
- [ ] **Step 4: Run** the tests, `bun run typecheck` and Biome. Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(claw-app): expand, collapse and copy links from Spaces folders`.

### Task 6: Ship 0.2.73 into the installed GoatBrowser and smoke test it

**Files:**
- Modify: `package.json` (`version` 0.2.73)
- Create: `.development-history/<date>-goatbrowser-arc-stage1.md` (repo root)

- [ ] **Step 1: Full checks.** From `packages/browseros-agent`, run `bun run --filter
  @browseros/claw-app test`, `bun run --filter @browseros/claw-app typecheck` and `bunx biome
  check apps/claw-app`. Expected: 0 failures.
- [ ] **Step 2: Build and pack.**
  - Build: `bun run --filter @browseros/claw-app build` (output in
    `apps/claw-app/dist/chrome-mv3`).
  - Pack: `C:\src\goat\src\out\Default_goatbrowser_x64\chrome.exe
    --pack-extension=<abs dist> --pack-extension-key=%USERPROFILE%\.goatbrowser\extension-key.pem
    --user-data-dir=<scratch dir> --no-message-box`.
  - Expected: `chrome-mv3.crx`, and the ID stays `bnmlkdgadhlnficokjebikdaaobpekpo`.
  - Never copy the key file anywhere.
- [ ] **Step 3: Test profile first.**
  - Copy the CRX over the out dir's `browseros_extensions\bnmlkdgadhlnficokjebikdaaobpekpo.crx`
    and set `external_version` to `0.2.73.0` in that folder's `bundled_extensions.json`.
  - Launch the out-dir build with a scratch profile on CDP port 9333.
  - Check through CDP on the `sidepanel.html?host=strip` target:
    - `chrome.alarms.get('goat.spaces.autoArchive')` exists;
    - the archive select shows "12 hours";
    - the tab menu lists Rename, Duplicate, Copy link and Archive tabs below;
    - the folder menu lists Copy links.
  - Close the browser with CDP `Browser.close`.
- [ ] **Step 4: Install.**
  - Stop the GoatBrowser processes under `%LOCALAPPDATA%\GoatBrowser`.
  - Copy the CRX into `%LOCALAPPDATA%\GoatBrowser\Application\155.0.8059.26\browseros_extensions\`
    and raise `external_version` to `0.2.73.0`.
  - Start GoatBrowser.
  - Check that `%LOCALAPPDATA%\GoatBrowser\User Data\Default\Extensions\bnmlkdgadhlnficokjebikdaaobpekpo\`
    gains a `0.2.73.0_0` folder.
  - Never touch `%LOCALAPPDATA%\BrowserClaw`.
- [ ] **Step 5: Commit and push**
  `chore(claw-app): release 0.2.73 with Arc tab housekeeping` (package.json and the history
  report). Then update the wiki page `proyek-browseros` via `wiki-create`.

---

## Later stages (outline only, each gets its own plan)

- **Stage 2:**
  - The command bar: extension page `commandbar.html` in a centred popup window, with shared
    actions from `spacesActions`.
  - One Chromium rebuild:
    - Ctrl+T dispatches the command bar (no empty tab on Esc);
    - Ctrl+Shift+C copies the URL unless DevTools has focus;
    - `chrome.browserOS` gets a per-window accent function;
    - the goat colour mixer gets a dark branch and reads the accent;
    - a `browseros.goat.backdrop` pref turns on the glass frame;
    - a mark is set on tabs opened by OS launch.
- **Stage 3:** the theme UI. A colour per space in the space menu, applied through the window
  accent on switch, with a contrast check at 4.5:1. The backdrop switch goes in Settings.
- **Stage 4:**
  - Peek: a content script catches cross-site link clicks from pinned tabs or with Shift; the
    worker opens a centred popup window at 70 %; an injected shadow-root bar offers "Open as
    tab" and close.
  - The quick-link window for OS-launched links.
- **Stage 5:** Air Traffic Control. Host rules per space in Settings; OS-launched links that
  match open in that space, and the rest go to the quick-link window.

## Deviation from the spec

The spec lists "new folder from the selection". The sidebar has no multi-select, so stage 1
ships "Move to new folder" for one pinned tab. Multi-select can come with the command bar in
stage 2, where selecting several results is natural.
