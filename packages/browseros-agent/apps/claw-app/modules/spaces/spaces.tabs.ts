/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Spaces on top of Chrome tab groups. In each window a space is the tab group
 * whose title is the space's name: switching spaces expands that group and
 * collapses the other spaces' groups, so the tab strip shows one space at a
 * time. Groups with any other title (an agent's "<client>/<task>" group, or
 * one the person made) are never moved, collapsed or adopted: BrowserOS neo
 * tracks agent tabs through their groups.
 */

import { spaceById, urlKey } from './spaces.model'
import {
  keepWindowsOnSpace,
  lastTabInSpace,
  setWindowSpaceId,
  updateSpaces,
  windowSpaceId,
} from './spaces.storage'
import type { Space, SpacesState } from './spaces.types'

const NO_GROUP = -1

/** Tab groups take one of Chrome's named colours; moss reads as green. */
const GROUP_COLOR = 'green' as const

const ids = (tabs: chrome.tabs.Tab[]) =>
  tabs.map((tab) => tab.id).filter((id): id is number => typeof id === 'number')

/** The group a space owns in a window, matched by its exact title. */
export async function spaceGroup(
  windowId: number,
  space: Space,
): Promise<chrome.tabGroups.TabGroup | undefined> {
  const groups = await chrome.tabGroups.query({ windowId })
  return groups.find((group) => group.title === space.name)
}

/** The space a tab is in, read from its group's title. */
export function spaceOfTab(
  tab: Pick<chrome.tabs.Tab, 'groupId'>,
  groups: readonly chrome.tabGroups.TabGroup[],
  spaces: readonly Space[],
): Space | undefined {
  if (tab.groupId === NO_GROUP) return undefined
  const group = groups.find((candidate) => candidate.id === tab.groupId)
  return group ? spaces.find((space) => space.name === group.title) : undefined
}

/** Puts tabs into a space's group, making the group when the window has none. */
export async function addTabsToSpace(
  tabIds: number[],
  windowId: number,
  space: Space,
): Promise<number | undefined> {
  if (tabIds.length === 0) return undefined
  const list = tabIds as [number, ...number[]]
  const existing = await spaceGroup(windowId, space)
  if (existing) {
    await chrome.tabs.group({ tabIds: list, groupId: existing.id })
    return existing.id
  }
  const groupId = await chrome.tabs.group({
    tabIds: list,
    createProperties: { windowId },
  })
  await chrome.tabGroups.update(groupId, {
    title: space.name,
    color: GROUP_COLOR,
  })
  return groupId
}

/**
 * Tabs that belong to no group and are not pinned in Chrome: the ones a
 * window had before Spaces, or new ones not yet filed. They join the space
 * on screen.
 */
export async function adoptLooseTabs(windowId: number, space: Space) {
  const loose = await chrome.tabs.query({
    windowId,
    groupId: NO_GROUP,
    pinned: false,
  })
  await addTabsToSpace(ids(loose), windowId, space)
}

/** Opens a page (or a new tab) in a space of a window and returns its tab. */
export async function openInSpace(
  windowId: number,
  space: Space,
  url?: string,
): Promise<number | undefined> {
  const tab = await chrome.tabs.create({ windowId, url, active: true })
  if (typeof tab.id !== 'number') return undefined
  await addTabsToSpace([tab.id], windowId, space)
  return tab.id
}

/** Collapses every other space's group in the window, never the shown one. */
async function collapseOtherSpaces(
  windowId: number,
  state: SpacesState,
  shown: Space,
) {
  const others = new Set(
    state.spaces.filter((space) => space.id !== shown.id).map((s) => s.name),
  )
  const groups = await chrome.tabGroups.query({ windowId })
  await Promise.all(
    groups
      .filter((group) => others.has(group.title ?? '') && !group.collapsed)
      .map((group) =>
        // A group holding the active tab refuses to collapse; that is fine.
        chrome.tabGroups.update(group.id, { collapsed: true }).catch(() => {}),
      ),
  )
}

/**
 * Shows a space in a window: files the loose tabs into the space being left,
 * returns to the tab last shown in the new space (or opens a new tab there),
 * and collapses the other spaces. The active tab moves first because Chrome
 * keeps the group of the active tab expanded.
 */
export async function switchSpace(
  windowId: number,
  state: SpacesState,
  toId: string,
) {
  const to = spaceById(state, toId)
  if (!to) return
  const from = spaceById(state, await windowSpaceId(windowId, state))
  if (from && from.id !== to.id) await adoptLooseTabs(windowId, from)

  const group = await spaceGroup(windowId, to)
  const tabs = group
    ? await chrome.tabs.query({ windowId, groupId: group.id })
    : []
  const last = await lastTabInSpace(windowId, to.id)
  const target = tabs.find((tab) => tab.id === last) ?? tabs.at(-1)
  // Recorded before any tab comes forward: the background switches a window
  // to the space of an activated tab, and must see this switch as done.
  await setWindowSpaceId(windowId, to.id)
  if (group) await chrome.tabGroups.update(group.id, { collapsed: false })
  if (typeof target?.id === 'number') {
    await chrome.tabs.update(target.id, { active: true })
  } else {
    await openInSpace(windowId, to)
  }
  await collapseOtherSpaces(windowId, state, to)
  // The last space used is what windows without a space of their own show
  // (after a restart, all of them); pin them to it before it changes.
  const others = await chrome.windows.getAll({ windowTypes: ['normal'] })
  await keepWindowsOnSpace(
    others.flatMap((win) =>
      typeof win.id === 'number' && win.id !== windowId ? [win.id] : [],
    ),
    state.lastSpaceId,
  )
  await updateSpaces((current) => ({ ...current, lastSpaceId: to.id }))
}

/**
 * Moves a tab to another space. When it was the tab on screen, the window
 * stays in its space and shows the next tab there, as Arc does.
 */
export async function moveTabToSpace(
  tab: chrome.tabs.Tab,
  state: SpacesState,
  spaceId: string,
) {
  const space = spaceById(state, spaceId)
  if (!space || typeof tab.id !== 'number') return
  const windowId = tab.windowId
  const shown = spaceById(state, await windowSpaceId(windowId, state))
  if (tab.active && shown && shown.id !== space.id) {
    const group = await spaceGroup(windowId, shown)
    const siblings = group
      ? (await chrome.tabs.query({ windowId, groupId: group.id })).filter(
          (candidate) => candidate.id !== tab.id,
        )
      : []
    const next = siblings.at(-1)
    if (typeof next?.id === 'number') {
      await chrome.tabs.update(next.id, { active: true })
    } else {
      await openInSpace(windowId, shown)
    }
  }
  await addTabsToSpace([tab.id], windowId, space)
  if (shown) await collapseOtherSpaces(windowId, state, shown)
}

/** Keeps every window's group title in step with a renamed space. */
export async function renameSpaceGroups(oldName: string, newName: string) {
  const groups = await chrome.tabGroups.query({})
  await Promise.all(
    groups
      .filter((group) => group.title === oldName)
      .map((group) => chrome.tabGroups.update(group.id, { title: newName })),
  )
}

/**
 * Lets go of a deleted space's tabs in every window: they leave the group
 * and stay open, so deleting a space never closes anything.
 */
export async function releaseSpaceTabs(space: Space) {
  const groups = await chrome.tabGroups.query({})
  for (const group of groups.filter((g) => g.title === space.name)) {
    const tabs = await chrome.tabs.query({ groupId: group.id })
    const tabIds = ids(tabs)
    if (tabIds.length)
      await chrome.tabs.ungroup(tabIds as [number, ...number[]])
  }
}

/** The open tab already showing a page, so opening it again focuses that tab. */
export function findTabForUrl(
  tabs: readonly chrome.tabs.Tab[],
  url: string,
): chrome.tabs.Tab | undefined {
  const key = urlKey(url)
  return tabs.find((tab) => tab.url && urlKey(tab.url) === key)
}
