/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The service-worker half of Spaces. The sidebar only runs while it is open,
 * so the background does the work that must happen at any time:
 *
 *   tab created  -> after a short wait, file it into the window's space
 *                   (unless something else, such as an agent, grouped it)
 *   tab activated -> remember it as the space's last tab, for switching back
 *   tab closed   -> keep it in the archive with the space it was closed in
 *   alarm        -> close tabs left unused past the auto-archive threshold;
 *                   the tab-closed step above files them in the archive
 *
 * Nothing runs until the person has opened the sidebar once (state.enabled),
 * and the toolbar button opens the sidebar.
 */

import { GOATBROWSER_EXTENSION_ID } from '@/modules/goatbrowser/goatbrowser-id'
import { idleTabsToArchive } from './spaces.auto-archive'
import { spaceById } from './spaces.model'
import {
  addToArchive,
  loadPinnedTabs,
  loadSpaces,
  rememberLastTab,
  SPACES_KEY,
  setTabTitle,
  unlinkTab,
  WINDOW_SPACE_KEY,
  windowSpaceId,
} from './spaces.storage'
import { addTabsToSpace, spaceOfTab, switchSpace } from './spaces.tabs'
import { applyWindowAccents } from './spaces.theme'

/**
 * How long a new tab stays unfiled. BrowserOS neo groups an agent's tab right
 * after creating it; waiting lets that happen first, so Spaces never pulls an
 * agent's tab out of its group.
 */
export const ADOPT_DELAY_MS = 1500

export { GOATBROWSER_EXTENSION_ID } from '@/modules/goatbrowser/goatbrowser-id'

/**
 * The auto-archive check runs on an alarm rather than a timer, because the
 * service worker sleeps between events; alarms wake it. A quarter hour is fine
 * grained enough for thresholds of 12 hours and up.
 */
export const AUTO_ARCHIVE_ALARM = 'goat.spaces.autoArchive'
const AUTO_ARCHIVE_PERIOD_MINUTES = 15

interface KnownTab {
  url: string
  title: string
  groupId: number
  windowId: number
}

const isWebPage = (url: string | undefined): url is string =>
  !!url && /^https?:\/\//.test(url)

export function registerSpaces() {
  // GoatBrowser shows the sidebar in its own tab strip, so the toolbar button
  // must not open a second copy in the side panel. Elsewhere the button opens
  // it there. Older builds without the API keep working without it.
  void chrome.sidePanel
    ?.setPanelBehavior?.({
      openPanelOnActionClick: chrome.runtime?.id !== GOATBROWSER_EXTENSION_ID,
    })
    .catch(() => {})

  // onRemoved only carries the tab id, so the archive needs what the tab was
  // showing; the worker can restart at any time, so it is primed on start.
  const known = new Map<number, KnownTab>()
  const remember = (tab: chrome.tabs.Tab) => {
    if (typeof tab.id !== 'number') return
    known.set(tab.id, {
      url: tab.url ?? tab.pendingUrl ?? '',
      title: tab.title ?? '',
      groupId: tab.groupId,
      windowId: tab.windowId,
    })
  }
  void chrome.tabs
    .query({})
    .then((tabs) => tabs.forEach(remember))
    .catch(() => {})

  chrome.tabs.onUpdated.addListener((_tabId, _change, tab) => remember(tab))

  chrome.tabs.onCreated.addListener((created) => {
    remember(created)
    if (created.pinned || created.groupId !== -1) return
    setTimeout(() => void adopt(created.id), ADOPT_DELAY_MS)
  })

  chrome.tabs.onActivated.addListener(({ tabId, windowId }) => {
    void (async () => {
      const state = await loadSpaces()
      if (!state.enabled) return
      const tab = await chrome.tabs.get(tabId)
      const groups = await chrome.tabGroups.query({ windowId })
      const space = spaceOfTab(tab, groups, state.spaces)
      if (!space) return
      await rememberLastTab(windowId, space.id, tabId)
      // A tab of another space came forward (a routed link, a switch from
      // the command bar): show that space, as Arc does. GoatBrowser only:
      // neo's sidebar keeps the space the person picked.
      if (
        chrome.runtime?.id === GOATBROWSER_EXTENSION_ID &&
        space.id !== (await windowSpaceId(windowId, state))
      ) {
        await switchSpace(windowId, state, space.id)
      }
    })().catch(() => {})
  })

  void ensureAutoArchiveAlarm().catch(() => {})

  // Window colours follow the space each window shows: re-paint when spaces
  // change (a colour picked), when a window switches space, and for new
  // windows.
  const paint = () => void applyWindowAccents().catch(() => {})
  paint()
  chrome.windows.onCreated.addListener(paint)
  chrome.storage.onChanged.addListener((changes, area) => {
    if (
      (area === 'local' && changes[SPACES_KEY]) ||
      (area === 'session' && changes[WINDOW_SPACE_KEY])
    ) {
      paint()
    }
  })
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === AUTO_ARCHIVE_ALARM) void runAutoArchive().catch(() => {})
  })

  chrome.tabs.onRemoved.addListener((tabId, { isWindowClosing }) => {
    const tab = known.get(tabId)
    known.delete(tabId)
    void unlinkTab(tabId)
      .then(() => setTabTitle(tabId, ''))
      .catch(() => {})
    // Closing a whole window is not closing its tabs one by one: Chrome's own
    // history restores windows, and the archive would flood.
    if (isWindowClosing || !tab || !isWebPage(tab.url)) return
    void (async () => {
      const state = await loadSpaces()
      if (!state.enabled) return
      const groups =
        tab.groupId === -1
          ? []
          : await chrome.tabGroups.query({ windowId: tab.windowId })
      const space = spaceOfTab(tab, groups, state.spaces)
      await addToArchive({
        title: tab.title || tab.url,
        url: tab.url,
        spaceName: space?.name ?? null,
        closedAt: Date.now(),
      })
    })().catch(() => {})
  })
}

/**
 * Starts the auto-archive alarm unless it already runs. This runs on every
 * worker start, which happens on most tab events; creating an alarm that
 * exists replaces it and restarts its countdown, so recreating it each time
 * would keep pushing the check back while the browser is in use.
 */
export async function ensureAutoArchiveAlarm() {
  if (await chrome.alarms.get(AUTO_ARCHIVE_ALARM)) return
  await chrome.alarms.create(AUTO_ARCHIVE_ALARM, {
    periodInMinutes: AUTO_ARCHIVE_PERIOD_MINUTES,
  })
}

/**
 * Closes every tab left unused past the threshold, across all windows, in one
 * call, and returns how many. Closing goes through the normal tab-removed path,
 * so archived tabs land in the archive the same way as tabs closed by hand.
 */
export async function runAutoArchive(now = Date.now()): Promise<number> {
  const state = await loadSpaces()
  if (!state.enabled || state.autoArchive === 'never') return 0
  const [tabs, groups, links] = await Promise.all([
    chrome.tabs.query({}),
    chrome.tabGroups.query({}),
    loadPinnedTabs(),
  ])
  const ids = idleTabsToArchive(state, tabs, groups, now, links)
  if (ids.length > 0) await chrome.tabs.remove(ids)
  return ids.length
}

/** Files a new tab into its window's space if it is still ungrouped. */
async function adopt(tabId: number | undefined) {
  if (typeof tabId !== 'number') return
  const state = await loadSpaces()
  if (!state.enabled) return
  const tab = await chrome.tabs.get(tabId).catch(() => null)
  if (!tab || tab.pinned || tab.groupId !== -1) return
  // Peek and quick-link windows are popups: their page is on its way
  // somewhere else, so it joins no space until it opens as a tab.
  const win = await chrome.windows.get(tab.windowId).catch(() => null)
  if (win?.type !== 'normal') return
  const space = spaceById(state, await windowSpaceId(tab.windowId, state))
  if (space) await addTabsToSpace([tabId], tab.windowId, space).catch(() => {})
}
