/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Where Spaces keeps its state. The spaces themselves, pinned tabs and
 * favourites persist in chrome.storage.local; the archive has its own key so
 * the background (which adds closed tabs) and the sidebar (which edits
 * spaces) rarely write the same value. Which space each window shows lives in
 * chrome.storage.session: window ids do not survive a browser restart.
 */

import { archiveTab, parseArchive, parseState } from './spaces.model'
import type { ArchivedTab, SpacesState } from './spaces.types'

export const SPACES_KEY = 'goat.spaces.v1'
export const ARCHIVE_KEY = 'goat.spaces.archive.v1'
export const WINDOW_SPACE_KEY = 'goat.spaces.windows'
export const LAST_TAB_KEY = 'goat.spaces.lastTab'
/** Tab id to the pinned entry it was opened from; tab ids end with the session. */
export const PINNED_TABS_KEY = 'goat.spaces.pinnedTabs'
/** Names given to tabs in the sidebar, by tab id, for this session only. */
export const TAB_TITLES_KEY = 'goat.spaces.tabTitles'
const MAX_TAB_TITLE = 80

export async function loadSpaces(): Promise<SpacesState> {
  const stored = await chrome.storage.local.get(SPACES_KEY)
  return parseState(stored[SPACES_KEY])
}

// One queue per page context, so two edits made in quick succession in the
// sidebar apply in order instead of the second overwriting the first.
let queue: Promise<unknown> = Promise.resolve()

/** Reads, edits and writes the state as one step; resolves to what was saved. */
export function updateSpaces(
  edit: (state: SpacesState) => SpacesState,
): Promise<SpacesState> {
  const run = queue.then(async () => {
    const next = edit(await loadSpaces())
    await chrome.storage.local.set({ [SPACES_KEY]: next })
    return next
  })
  queue = run.catch(() => {})
  return run
}

export async function loadArchive(): Promise<ArchivedTab[]> {
  const stored = await chrome.storage.local.get(ARCHIVE_KEY)
  return parseArchive(stored[ARCHIVE_KEY])
}

export function updateArchive(
  edit: (archive: ArchivedTab[]) => ArchivedTab[],
): Promise<ArchivedTab[]> {
  const run = queue.then(async () => {
    const next = edit(await loadArchive())
    await chrome.storage.local.set({ [ARCHIVE_KEY]: next })
    return next
  })
  queue = run.catch(() => {})
  return run
}

export function addToArchive(tab: Omit<ArchivedTab, 'id'>) {
  return updateArchive((archive) => archiveTab(archive, tab))
}

type WindowSpaces = Record<string, string>

async function readSession<T extends object>(key: string): Promise<T> {
  const stored = await chrome.storage.session.get(key)
  const value = stored[key]
  return (typeof value === 'object' && value !== null ? value : {}) as T
}

/** The space a window shows: its own pick, else the last space used. */
export async function windowSpaceId(
  windowId: number,
  state: SpacesState,
): Promise<string> {
  const picks = await readSession<WindowSpaces>(WINDOW_SPACE_KEY)
  const pick = picks[String(windowId)]
  return pick && state.spaces.some((space) => space.id === pick)
    ? pick
    : state.lastSpaceId
}

export async function setWindowSpaceId(windowId: number, spaceId: string) {
  const picks = await readSession<WindowSpaces>(WINDOW_SPACE_KEY)
  await chrome.storage.session.set({
    [WINDOW_SPACE_KEY]: { ...picks, [String(windowId)]: spaceId },
  })
}

/**
 * Records `spaceId` for each window that has no space of its own yet. A
 * window without one shows the last space used; call this before that
 * changes so those windows keep the space they show.
 */
export async function keepWindowsOnSpace(
  windowIds: readonly number[],
  spaceId: string,
) {
  const picks = await readSession<WindowSpaces>(WINDOW_SPACE_KEY)
  const missing = windowIds.filter((id) => !(String(id) in picks))
  if (!missing.length) return
  const added = Object.fromEntries(missing.map((id) => [String(id), spaceId]))
  await chrome.storage.session.set({
    [WINDOW_SPACE_KEY]: { ...picks, ...added },
  })
}

const lastTabKey = (windowId: number, spaceId: string) =>
  `${windowId}:${spaceId}`

/** The tab last shown in a space of a window, to return to on switching. */
export async function lastTabInSpace(
  windowId: number,
  spaceId: string,
): Promise<number | null> {
  const tabs = await readSession<Record<string, number>>(LAST_TAB_KEY)
  return tabs[lastTabKey(windowId, spaceId)] ?? null
}

export async function loadPinnedTabs(): Promise<Record<string, string>> {
  return readSession<Record<string, string>>(PINNED_TABS_KEY)
}

// The background (closing tabs) and the sidebar (linking, renaming) edit the
// same session maps; one queue per page context keeps each read-edit-write
// whole, so a burst of closing tabs cannot overwrite a rename made meanwhile.
let sessionQueue: Promise<unknown> = Promise.resolve()

/** Edits one session map as a single step; returning null writes nothing. */
function updateSessionMap(
  key: string,
  edit: (map: Record<string, string>) => Record<string, string> | null,
): Promise<void> {
  const run = sessionQueue.then(async () => {
    const next = edit(await readSession<Record<string, string>>(key))
    if (next) await chrome.storage.session.set({ [key]: next })
  })
  sessionQueue = run.catch(() => {})
  return run
}

export function linkPinnedTab(tabId: number, pinnedId: string) {
  return updateSessionMap(PINNED_TABS_KEY, (links) =>
    links[String(tabId)] === pinnedId
      ? null
      : { ...links, [String(tabId)]: pinnedId },
  )
}

export function unlinkTab(tabId: number) {
  return updateSessionMap(PINNED_TABS_KEY, (links) => {
    if (!(String(tabId) in links)) return null
    const { [String(tabId)]: _gone, ...rest } = links
    return rest
  })
}

export async function loadTabTitles(): Promise<Record<string, string>> {
  return readSession<Record<string, string>>(TAB_TITLES_KEY)
}

/** Names a tab in the sidebar; an empty name clears it back to the page title. */
export function setTabTitle(tabId: number, title: string) {
  const trimmed = title.trim().slice(0, MAX_TAB_TITLE)
  return updateSessionMap(TAB_TITLES_KEY, (titles) => {
    const { [String(tabId)]: old, ...rest } = titles
    if (!trimmed) return old === undefined ? null : rest
    return old === trimmed ? null : { ...rest, [String(tabId)]: trimmed }
  })
}

export async function rememberLastTab(
  windowId: number,
  spaceId: string,
  tabId: number,
) {
  const tabs = await readSession<Record<string, number>>(LAST_TAB_KEY)
  await chrome.storage.session.set({
    [LAST_TAB_KEY]: { ...tabs, [lastTabKey(windowId, spaceId)]: tabId },
  })
}
