/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Where command bar results come from and what choosing one does. Actions
 * reuse the Spaces sidebar's own actions, so the bar and the sidebar change
 * tabs and spaces the same way.
 */

import { spacesActions } from '@/modules/spaces/spaces.actions'
import { spaceById } from '@/modules/spaces/spaces.model'
import {
  loadPinnedTabs,
  loadSpaces,
  windowSpaceId,
} from '@/modules/spaces/spaces.storage'
import { addTabsToSpace, openInSpace } from '@/modules/spaces/spaces.tabs'
import { sidebarView } from '@/modules/spaces/spaces.view'
import { searchOrNavigate, toggleSidebar } from './browser-os'
import type { CommandItem } from './command-bar.model'

const FIXED_ACTIONS: readonly [string, string][] = [
  ['new-folder', 'New folder'],
  ['copy-link', 'Copy link'],
  ['copy-space', 'Copy space as Markdown'],
  ['duplicate', 'Duplicate tab'],
  ['pin', 'Pin tab'],
  ['archive', 'Archive tab'],
  ['mute-all', 'Mute all tabs'],
  ['unmute-all', 'Unmute all tabs'],
  ['toggle-sidebar', 'Toggle sidebar'],
]

const isWeb = (url: string | undefined) => !!url && /^https?:\/\//.test(url)

async function shownSpace(windowId: number) {
  const state = await loadSpaces()
  return {
    state,
    space:
      spaceById(state, await windowSpaceId(windowId, state)) ?? state.spaces[0],
  }
}

/** Every candidate for one query: actions, open tabs, pins, history, bookmarks. */
export async function gatherItems(
  windowId: number,
  query: string,
): Promise<CommandItem[]> {
  const { state, space } = await shownSpace(windowId)
  const text = query.trim()
  const actions: CommandItem[] = [
    ...FIXED_ACTIONS.map(([actionId, title]) => ({
      id: `action:${actionId}`,
      kind: 'action' as const,
      title,
      actionId,
    })),
    ...state.spaces
      .filter((other) => other.id !== space.id)
      .flatMap((other) => [
        {
          id: `action:switch:${other.id}`,
          kind: 'action' as const,
          title: `Switch to ${other.name}`,
          actionId: `switch:${other.id}`,
        },
        {
          id: `action:move:${other.id}`,
          kind: 'action' as const,
          title: `Move tab to ${other.name}`,
          actionId: `move:${other.id}`,
        },
      ]),
  ]
  const tabs = (await chrome.tabs.query({ windowId })).flatMap(
    (tab): CommandItem[] =>
      typeof tab.id === 'number' && isWeb(tab.url)
        ? [
            {
              id: `tab:${tab.id}`,
              kind: 'tab',
              title: tab.title || tab.url || '',
              url: tab.url,
              tabId: tab.id,
              detail: 'Switch to tab',
            },
          ]
        : [],
  )
  const pinned = (state.pinned[space.id] ?? []).flatMap(
    (entry): CommandItem[] =>
      entry.kind === 'tab'
        ? [
            {
              id: `pinned:${entry.id}`,
              kind: 'pinned',
              title: entry.title,
              url: entry.url,
              detail: `Pinned in ${space.name}`,
            },
          ]
        : [],
  )
  const [history, bookmarks] = text
    ? await Promise.all([
        chrome.history.search({ text, maxResults: 12, startTime: 0 }),
        chrome.bookmarks.search(text),
      ])
    : [[], []]
  return [
    ...actions,
    ...tabs,
    ...pinned,
    ...history.flatMap((entry): CommandItem[] =>
      isWeb(entry.url)
        ? [
            {
              id: `history:${entry.id}`,
              kind: 'history',
              title: entry.title || entry.url || '',
              url: entry.url,
            },
          ]
        : [],
    ),
    ...bookmarks.flatMap((entry): CommandItem[] =>
      isWeb(entry.url)
        ? [
            {
              id: `bookmark:${entry.id}`,
              kind: 'bookmark',
              title: entry.title || entry.url || '',
              url: entry.url,
            },
          ]
        : [],
    ),
  ]
}

/** Does what a chosen result means; resolves once the browser has acted. */
export async function runItem(item: CommandItem, windowId: number) {
  const { space } = await shownSpace(windowId)
  const actions = spacesActions(windowId)
  const [active] = await chrome.tabs.query({ windowId, active: true })

  if (item.kind === 'tab' && typeof item.tabId === 'number') {
    await chrome.tabs.update(item.tabId, { active: true })
    return
  }
  if (item.kind === 'search') {
    const tabId = await searchOrNavigate(item.title, windowId)
    if (tabId >= 0) {
      await addTabsToSpace([tabId], windowId, space)
    } else if (
      /^[a-z][a-z0-9+.-]*:\/\/|^[\w-]+(\.[\w-]+)+(\/|$)/i.test(item.title)
    ) {
      // Without the GoatBrowser API, an address can still be opened.
      const url = item.title.includes('://')
        ? item.title
        : `https://${item.title}`
      await openInSpace(windowId, space, url)
    }
    return
  }
  if (item.url && item.kind !== 'action') {
    await openInSpace(windowId, space, item.url)
    return
  }

  const [verb, spaceId] = (item.actionId ?? '').split(':')
  switch (verb) {
    case 'new-folder':
      await actions.addFolder(space.id)
      return
    case 'copy-link':
      if (isWeb(active?.url)) await actions.copyLink(active.url as string)
      return
    case 'copy-space': {
      // The same Today list the sidebar draws: the space's own open tabs,
      // without the ones standing in for its pins.
      const [state, tabs, groups, links] = await Promise.all([
        loadSpaces(),
        chrome.tabs.query({ windowId }),
        chrome.tabGroups.query({ windowId }),
        loadPinnedTabs(),
      ])
      const today = sidebarView(state, tabs, groups, space.id, links).tabs
      await actions.copySpaceAsMarkdown(space, today)
      return
    }
    case 'duplicate':
      if (typeof active?.id === 'number') await actions.duplicateTab(active.id)
      return
    case 'pin':
      if (active && isWeb(active.url)) await actions.pinTab(space.id, active)
      return
    case 'archive':
      if (typeof active?.id === 'number') await actions.closeTab(active.id)
      return
    case 'mute-all':
      await actions.setAllMuted(true)
      return
    case 'unmute-all':
      await actions.setAllMuted(false)
      return
    case 'toggle-sidebar':
      await toggleSidebar(windowId)
      return
    case 'switch':
      if (spaceId) await actions.switchTo(spaceId)
      return
    case 'move':
      if (active && spaceId) await actions.moveTab(active, spaceId)
      return
  }
}
