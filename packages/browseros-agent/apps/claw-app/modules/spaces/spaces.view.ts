/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What the sidebar draws for one window, worked out from the stored state and
 * the window's tabs and groups. Kept pure so the rules (which tabs belong to
 * the space on screen, which open tab a pinned page is showing in) are tested
 * without a browser.
 */

import { pinnedTree, spaceById, urlKey } from './spaces.model'
import type {
  PinnedFolder,
  PinnedTab,
  Space,
  SpacesState,
} from './spaces.types'

type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup

export interface PinnedRowView {
  pinned: PinnedTab
  /** The open tab showing this page in the space, if any. */
  tab?: Tab
  /** The pin's own tab has navigated away from the pinned page. */
  wandered: boolean
}

export type PinnedNodeView =
  | ({ kind: 'tab' } & PinnedRowView)
  | { kind: 'folder'; folder: PinnedFolder; rows: PinnedRowView[] }

export interface OtherGroupView {
  group: Group
  tabs: Tab[]
}

export interface SidebarView {
  space: Space
  pinned: PinnedNodeView[]
  /** Open tabs in the space that are not showing a pinned page. */
  tabs: Tab[]
  /** Groups that are not spaces, such as an agent's, with their tabs. */
  otherGroups: OtherGroupView[]
  /** Tabs pinned in Chrome itself, which sit outside every space. */
  chromePinned: Tab[]
}

export function sidebarView(
  state: SpacesState,
  tabs: readonly Tab[],
  groups: readonly Group[],
  shownSpaceId: string,
  /**
   * Tab id to pinned id for tabs opened from a pin (session storage). The
   * link keeps a pinned tab under its pin after it leaves the pinned page,
   * so it can go back, as Arc's pinned tabs do.
   */
  links: Readonly<Record<string, string>> = {},
): SidebarView {
  const space = spaceById(state, shownSpaceId) ?? state.spaces[0]
  const spaceNames = new Set(state.spaces.map((candidate) => candidate.name))
  const group = groups.find((candidate) => candidate.title === space.name)
  // Loose tabs are about to be filed into the space on screen (the
  // background does it shortly), so they are drawn there already.
  const inSpace = tabs.filter(
    (tab) =>
      !tab.pinned &&
      ((group !== undefined && tab.groupId === group.id) || tab.groupId === -1),
  )

  const claimed = new Set<number>()
  const pageKey = (tab: Tab) => urlKey(tab.url ?? tab.pendingUrl ?? '')
  const unclaimed = (tab: Tab): tab is Tab & { id: number } =>
    typeof tab.id === 'number' && !claimed.has(tab.id)
  const match = (pinned: PinnedTab): PinnedRowView => {
    const key = urlKey(pinned.url)
    const tab =
      inSpace.find(
        (candidate) =>
          unclaimed(candidate) && links[String(candidate.id)] === pinned.id,
      ) ??
      inSpace.find(
        (candidate) => unclaimed(candidate) && pageKey(candidate) === key,
      )
    if (!tab) return { pinned, wandered: false }
    claimed.add(tab.id as number)
    return { pinned, tab, wandered: pageKey(tab) !== key }
  }

  const pinned: PinnedNodeView[] = pinnedTree(state.pinned[space.id] ?? []).map(
    (node) =>
      'folder' in node
        ? { kind: 'folder', folder: node.folder, rows: node.tabs.map(match) }
        : { kind: 'tab', ...match(node) },
  )

  const otherGroups = groups
    .filter((candidate) => !spaceNames.has(candidate.title ?? ''))
    .map((candidate) => ({
      group: candidate,
      tabs: tabs.filter((tab) => tab.groupId === candidate.id),
    }))
    .filter((entry) => entry.tabs.length > 0)

  return {
    space,
    pinned,
    tabs: inSpace.filter(
      (tab) => typeof tab.id === 'number' && !claimed.has(tab.id),
    ),
    otherGroups,
    chromePinned: tabs.filter((tab) => tab.pinned),
  }
}

/**
 * A tab's label: the name given to it in the sidebar, else its title, else
 * its address, else "New Tab".
 */
export function tabLabel(
  tab: Pick<Tab, 'title' | 'url' | 'pendingUrl'>,
  renamed?: string,
): string {
  if (renamed) return renamed
  const url = tab.url || tab.pendingUrl || ''
  if (tab.title && tab.title !== url) return tab.title
  if (!url || /^chrome:\/\/newtab/.test(url)) return 'New Tab'
  return url.replace(/^https?:\/\/(www\.)?/, '')
}
