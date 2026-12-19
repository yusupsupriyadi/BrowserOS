/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The service-worker half of Peek (Arc's floating link preview) and of the
 * quick-link window GoatBrowser opens for links from other apps:
 *
 *   content script asks  -> is this page pinned, is it in a Peek or quick link
 *   content script peeks -> open a popup window over the source window
 *   bar "Open as tab"    -> open the page as a tab in its space, close popup
 *   quick-link "Move to" -> the same, into the space the person picked
 *   bar "Close" / Esc    -> close the popup
 *
 * Popup windows cannot take tabs from normal windows (tabs.move refuses), so
 * "Open as tab" reopens the address in a normal window.
 */

import {
  getQuickLinkWindows,
  isGoatBrowser,
} from '@/modules/command-bar/browser-os'
import { isPinnedUrl, spaceById } from '@/modules/spaces/spaces.model'
import {
  loadPinnedTabs,
  loadSpaces,
  setWindowSpaceId,
  windowSpaceId,
} from '@/modules/spaces/spaces.storage'
import {
  addTabsToSpace,
  openInSpace,
  switchSpace,
} from '@/modules/spaces/spaces.tabs'
import { peekBounds } from './peek.model'

/** Peek window id to the window it was opened from (session storage). */
export const PEEK_WINDOWS_KEY = 'goat.peek.windows'

export type PeekMessage =
  | { type: 'goat-peek:context' }
  | { type: 'goat-peek:open'; url: string }
  | { type: 'goat-peek:expand' }
  | { type: 'goat-peek:move'; spaceId: string }
  | { type: 'goat-peek:close' }

export interface PeekContextReply {
  pinned: boolean
  bar: 'peek' | 'quick' | null
  /** The spaces a quick-link page can be moved into; empty elsewhere. */
  spaces: { id: string; name: string }[]
}

async function peekWindows(): Promise<Record<string, number>> {
  const stored = await chrome.storage.session.get(PEEK_WINDOWS_KEY)
  const value = stored[PEEK_WINDOWS_KEY]
  return typeof value === 'object' && value !== null
    ? (value as Record<string, number>)
    : {}
}

export async function contextFor(
  tab: chrome.tabs.Tab,
): Promise<PeekContextReply> {
  const [peeks, quick] = await Promise.all([
    peekWindows(),
    getQuickLinkWindows(),
  ])
  const bar =
    String(tab.windowId) in peeks
      ? 'peek'
      : quick.includes(tab.windowId)
        ? 'quick'
        : null
  if (bar === 'peek') return { pinned: false, bar, spaces: [] }
  if (bar === 'quick') {
    const state = await loadSpaces()
    const spaces = state.spaces.map(({ id, name }) => ({ id, name }))
    return { pinned: false, bar, spaces }
  }
  const [state, links] = await Promise.all([loadSpaces(), loadPinnedTabs()])
  const linked = typeof tab.id === 'number' && String(tab.id) in links
  const url = tab.url ?? ''
  const pinned =
    state.enabled &&
    (linked || state.spaces.some((space) => isPinnedUrl(state, space.id, url)))
  return { pinned, bar: null, spaces: [] }
}

async function openPeek(url: string, sourceWindowId: number) {
  const source = await chrome.windows.get(sourceWindowId)
  const created = await chrome.windows.create({
    url,
    type: 'popup',
    focused: true,
    ...peekBounds(source),
  })
  if (typeof created?.id !== 'number') return
  const peeks = await peekWindows()
  await chrome.storage.session.set({
    [PEEK_WINDOWS_KEY]: { ...peeks, [String(created.id)]: sourceWindowId },
  })
}

/**
 * Opens the popup's page as a tab in a normal window: in `spaceId` when the
 * person picked one, else in the space that window shows. Filing the tab
 * into another space makes the window switch to it, as activating any tab of
 * a space does.
 *
 * The window is the one the Peek came from. When that one has closed, the
 * last focused normal window takes the page; when no normal window is left, a
 * new one opens on it, filed into the space.
 */
export async function expandToSpace(tab: chrome.tabs.Tab, spaceId?: string) {
  const url = tab.url
  if (!url) return
  const state = await loadSpaces()
  const target = await expandTarget(tab.windowId)
  const space =
    (spaceId ? spaceById(state, spaceId) : undefined) ??
    (typeof target === 'number'
      ? spaceById(state, await windowSpaceId(target, state))
      : undefined) ??
    state.spaces[0]

  if (typeof target !== 'number') {
    const made = await chrome.windows.create({ url, type: 'normal' })
    const madeTab = made?.tabs?.[0]?.id
    if (space && typeof made?.id === 'number' && typeof madeTab === 'number') {
      await addTabsToSpace([madeTab], made.id, space)
      await setWindowSpaceId(made.id, space.id)
    }
  } else if (space) {
    const tabId = await openInSpace(target, space, url)
    // The new tab came forward before it joined its group, so the window has
    // not followed it into another space yet.
    if (space.id !== (await windowSpaceId(target, state))) {
      await switchSpace(target, state, space.id)
      if (typeof tabId === 'number') {
        await chrome.tabs.update(tabId, { active: true })
      }
    }
    await chrome.windows.update(target, { focused: true })
  } else {
    await chrome.tabs.create({ windowId: target, url, active: true })
    await chrome.windows.update(target, { focused: true })
  }
  await chrome.windows.remove(tab.windowId).catch(() => {})
}

/** The normal window an expanded Peek goes to, or undefined when none is left. */
async function expandTarget(peekWindowId: number | undefined) {
  const peeks = await peekWindows()
  const source = peeks[String(peekWindowId)]
  if (typeof source === 'number') {
    const alive = await chrome.windows.get(source).catch(() => null)
    if (alive) return source
  }
  const last = await chrome.windows
    .getLastFocused({ windowTypes: ['normal'] })
    .catch(() => null)
  return typeof last?.id === 'number' ? last.id : undefined
}

export function registerPeek() {
  if (!isGoatBrowser()) return
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const type = (message as { type?: string } | null)?.type
    const tab = sender.tab
    if (!tab || typeof type !== 'string' || !type.startsWith('goat-peek:')) {
      return false
    }
    const msg = message as PeekMessage
    const work = (async () => {
      // context and open work from any window; expand, move, close only from
      // Peek or quick-link windows.
      if (msg.type === 'goat-peek:context') {
        return contextFor(tab)
      }
      if (msg.type === 'goat-peek:open') {
        await openPeek(msg.url, tab.windowId)
        return true
      }

      // Remaining messages (expand, move, close) only work in Peek or quick-link windows
      const [peeks, quick] = await Promise.all([
        peekWindows(),
        getQuickLinkWindows(),
      ])
      const isLinkWindow =
        String(tab.windowId) in peeks || quick.includes(tab.windowId)
      if (!isLinkWindow) return false

      switch (msg.type) {
        case 'goat-peek:expand':
          await expandToSpace(tab)
          return true
        case 'goat-peek:move':
          await expandToSpace(tab, msg.spaceId)
          return true
        case 'goat-peek:close':
          await chrome.windows.remove(tab.windowId).catch(() => {})
          return true
      }
    })()
    work.then(sendResponse, () => sendResponse(null))
    return true
  })

  chrome.windows.onRemoved.addListener((windowId) => {
    void peekWindows().then((peeks) => {
      if (!(String(windowId) in peeks)) return
      const { [String(windowId)]: _gone, ...rest } = peeks
      return chrome.storage.session.set({ [PEEK_WINDOWS_KEY]: rest })
    })
  })
}
