/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Which tabs Spaces closes into the archive after they sit unused, as Arc's
 * auto-archive does. Kept pure so the protections below are tested without a
 * browser; the background worker runs it on an alarm and closes what it
 * returns, and its tab-removed listener files them in the archive.
 */

import { isPinnedUrl, urlKey } from './spaces.model'
import {
  AUTO_ARCHIVE_MS,
  type AutoArchiveAfter,
  type SpacesState,
} from './spaces.types'

type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup

export function setAutoArchive(
  state: SpacesState,
  after: AutoArchiveAfter,
): SpacesState {
  return { ...state, autoArchive: after }
}

/**
 * The ids of tabs to close now. Only tabs that belong to a space (in a space's
 * group, or loose and about to be filed) are candidates: groups that are not
 * spaces belong to someone else, such as an agent at work. The active tab,
 * audible tabs, Chrome-pinned tabs and pages kept as pins or favourites always
 * stay, so a window never loses the tab on screen. A pin's own tab (`links`,
 * tab id to pinned id) stays too, even after it left the pinned page. Only web
 * pages are candidates: the archive reopens by URL, so a local or browser page
 * closed here could not come back.
 */
export function idleTabsToArchive(
  state: SpacesState,
  tabs: readonly Tab[],
  groups: readonly Group[],
  now: number,
  links: Readonly<Record<string, string>> = {},
): number[] {
  if (state.autoArchive === 'never') return []
  const limit = AUTO_ARCHIVE_MS[state.autoArchive]
  const spaceByGroup = new Map<number, string>()
  for (const group of groups) {
    const space = state.spaces.find(
      (candidate) => candidate.name === group.title,
    )
    if (space) spaceByGroup.set(group.id, space.id)
  }
  const pinIds = new Set(
    Object.values(state.pinned)
      .flat()
      .map((entry) => entry.id),
  )
  const favorites = new Set(
    state.favorites.map((favorite) => urlKey(favorite.url)),
  )

  return tabs
    .filter((tab) => {
      if (typeof tab.id !== 'number' || typeof tab.lastAccessed !== 'number') {
        return false
      }
      if (tab.active || tab.audible || tab.pinned) return false
      if (pinIds.has(links[String(tab.id)] ?? '')) return false
      if (now - tab.lastAccessed < limit) return false
      const spaceId =
        tab.groupId === -1 ? state.lastSpaceId : spaceByGroup.get(tab.groupId)
      if (!spaceId) return false
      const url = tab.url ?? tab.pendingUrl ?? ''
      if (!/^https?:\/\//.test(url)) return false
      if (favorites.has(urlKey(url))) return false
      return !isPinnedUrl(state, spaceId, url)
    })
    .map((tab) => tab.id as number)
}
