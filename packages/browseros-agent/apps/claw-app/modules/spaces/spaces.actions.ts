/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What the sidebar's controls do, for one window: each action edits the
 * stored state through the pure model, moves tabs through the tab-group
 * layer, or both, in the order that keeps the two in step (a space is renamed
 * in storage and then in every window's group title).
 */

import { showCommandBar } from '@/modules/command-bar/browser-os'
import { toastSuccess } from '@/modules/toast/toast'
import { setAutoArchive } from './spaces.auto-archive'
import { spaceAsMarkdown } from './spaces.markdown'
import {
  addFavorite,
  addFolder,
  addSpace,
  moveSpace,
  moveToFolder,
  pinTab,
  removeFavorite,
  removeSpace,
  renamePinned,
  renameSpace,
  setSpaceIcon,
  spaceById,
  spaceNameProblem,
  toggleFolder,
  unpin,
  urlKey,
} from './spaces.model'
import {
  folderLinks,
  moveToNewFolder,
  replacePinnedUrl,
  setAllFolders,
} from './spaces.pinned'
import {
  linkPinnedTab,
  loadSpaces,
  setTabTitle,
  setWindowSpaceId,
  updateArchive,
  updateSpaces,
  windowSpaceId,
} from './spaces.storage'
import {
  adoptLooseTabs,
  findTabForUrl,
  moveTabToSpace,
  openInSpace,
  releaseSpaceTabs,
  renameSpaceGroups,
  switchSpace,
} from './spaces.tabs'
import { setSpaceColor } from './spaces.theme'
import type {
  ArchivedTab,
  AutoArchiveAfter,
  Favorite,
  Space,
  SpaceColor,
  SpaceIcon,
} from './spaces.types'

type Tab = chrome.tabs.Tab

const pageOf = (tab: Tab) => ({
  title: tab.title ?? '',
  url: tab.url ?? tab.pendingUrl ?? '',
})

export function spacesActions(windowId: number) {
  const shownSpace = async (): Promise<Space> => {
    const state = await loadSpaces()
    return (
      spaceById(state, await windowSpaceId(windowId, state)) ?? state.spaces[0]
    )
  }

  return {
    /**
     * First opening of the sidebar: switches Spaces on and files the
     * window's loose tabs into the space it shows.
     */
    async enable() {
      const state = await updateSpaces((current) => ({
        ...current,
        enabled: true,
      }))
      const spaceId = await windowSpaceId(windowId, state)
      const space = spaceById(state, spaceId) ?? state.spaces[0]
      await setWindowSpaceId(windowId, space.id)
      await adoptLooseTabs(windowId, space)
    },

    activateTab: (tabId: number) => chrome.tabs.update(tabId, { active: true }),
    closeTab: (tabId: number) => chrome.tabs.remove(tabId),
    renameTab: (tabId: number, title: string) => setTabTitle(tabId, title),
    duplicateTab: (tabId: number) => chrome.tabs.duplicate(tabId),
    copyLink: (url: string) => navigator.clipboard.writeText(url),

    /**
     * Closes the Today tabs listed after this one, as Arc's "archive tabs
     * below"; the background files them in the archive as they close.
     */
    async archiveTabsBelow(tabId: number, tabs: readonly Tab[]) {
      const index = tabs.findIndex((tab) => tab.id === tabId)
      const below = tabs
        .slice(index + 1)
        .flatMap((tab) => (typeof tab.id === 'number' ? [tab.id] : []))
      if (index !== -1 && below.length > 0) await chrome.tabs.remove(below)
    },

    /** Mutes or unmutes every tab in the window, as Arc's "mute all tabs". */
    async setAllMuted(muted: boolean) {
      const tabs = await chrome.tabs.query({ windowId })
      await Promise.all(
        tabs.flatMap((tab) =>
          typeof tab.id === 'number'
            ? [chrome.tabs.update(tab.id, { muted })]
            : [],
        ),
      )
    },

    /**
     * "New Tab" opens GoatBrowser's command bar, as Ctrl+T does; browsers
     * without it get a plain new tab in the space.
     */
    async newTab() {
      if (await showCommandBar(windowId)) return
      await openInSpace(windowId, await shownSpace())
    },

    /**
     * A pinned page: its open tab if there is one, else a new tab for it.
     * Either way the tab is linked to the pin, so it stays under the pin if
     * it navigates away and can go back to the pinned page.
     */
    async openPinned(url: string, tabId?: number, pinnedId?: string) {
      let opened = tabId
      if (typeof opened === 'number') {
        await chrome.tabs.update(opened, { active: true })
      } else {
        opened = await openInSpace(windowId, await shownSpace(), url)
      }
      if (pinnedId && typeof opened === 'number') {
        await linkPinnedTab(opened, pinnedId)
      }
    },

    setAllFolders: (spaceId: string, open: boolean) =>
      updateSpaces((state) => setAllFolders(state, spaceId, open)),

    async copyFolderLinks(
      spaceId: string,
      folderId: string,
      format: 'plain' | 'markdown',
    ) {
      const text = folderLinks(await loadSpaces(), spaceId, folderId, format)
      if (text) await navigator.clipboard.writeText(text)
    },

    async copySpaceAsMarkdown(space: Space, tabs: readonly Tab[]) {
      const state = await loadSpaces()
      const markdown = spaceAsMarkdown(state, space, tabs)
      await navigator.clipboard.writeText(markdown)
      toastSuccess('Space copied as Markdown')
    },

    /** Puts a pinned tab in a new folder; returns its id so it can be renamed. */
    async moveToNewFolder(spaceId: string, pinnedId: string): Promise<string> {
      let folderId = ''
      await updateSpaces((state) => {
        const made = moveToNewFolder(state, spaceId, pinnedId)
        folderId = made.folderId
        return made.state
      })
      return folderId
    },

    backToPinned: (tabId: number, url: string) =>
      chrome.tabs.update(tabId, { url }),
    replacePinnedUrl: (spaceId: string, id: string, url: string) =>
      updateSpaces((state) => replacePinnedUrl(state, spaceId, id, url)),

    /**
     * A favourite focuses a tab already showing it anywhere in the window
     * (switching to that tab's space), else opens in the space on screen.
     */
    async openFavorite(favorite: Favorite, tabs: readonly Tab[]) {
      const existing = findTabForUrl(tabs, favorite.url)
      if (typeof existing?.id === 'number') {
        await chrome.tabs.update(existing.id, { active: true })
        return
      }
      await openInSpace(windowId, await shownSpace(), favorite.url)
    },

    async switchTo(spaceId: string) {
      await switchSpace(windowId, await loadSpaces(), spaceId)
    },

    /**
     * Pins a tab's page and makes that tab the pin's own tab, as Arc does, so
     * it stays under the pin when it navigates on.
     */
    async pinTab(spaceId: string, tab: Tab) {
      const page = pageOf(tab)
      const state = await updateSpaces((current) =>
        pinTab(current, spaceId, page),
      )
      const key = urlKey(page.url)
      const pin = (state.pinned[spaceId] ?? []).findLast(
        (entry) => entry.kind === 'tab' && urlKey(entry.url) === key,
      )
      if (pin && typeof tab.id === 'number') await linkPinnedTab(tab.id, pin.id)
      return state
    },
    unpin: (spaceId: string, id: string) =>
      updateSpaces((state) => unpin(state, spaceId, id)),
    renamePinned: (spaceId: string, id: string, name: string) =>
      updateSpaces((state) => renamePinned(state, spaceId, id, name)),
    toggleFolder: (spaceId: string, id: string) =>
      updateSpaces((state) => toggleFolder(state, spaceId, id)),
    moveToFolder: (spaceId: string, id: string, folderId: string | null) =>
      updateSpaces((state) => moveToFolder(state, spaceId, id, folderId)),

    /** Makes a folder and returns its id, so the sidebar can rename it. */
    async addFolder(spaceId: string): Promise<string> {
      let folderId = ''
      await updateSpaces((state) => {
        const made = addFolder(state, spaceId)
        folderId = made.folder.id
        return made.state
      })
      return folderId
    },

    addFavorite: (tab: Tab) =>
      updateSpaces((state) => addFavorite(state, pageOf(tab))),
    addFavoritePage: (page: { title: string; url: string }) =>
      updateSpaces((state) => addFavorite(state, page)),
    removeFavorite: (id: string) =>
      updateSpaces((state) => removeFavorite(state, id)),

    async moveTab(tab: Tab, spaceId: string) {
      await moveTabToSpace(tab, await loadSpaces(), spaceId)
    },

    /** Adds a space, shows it in this window and returns it for renaming. */
    async createSpace(): Promise<Space | null> {
      let created: Space | null = null
      await updateSpaces((state) => {
        const result = addSpace(state)
        created = result.space
        return result.state
      })
      const space = created as Space | null
      if (space) await switchSpace(windowId, await loadSpaces(), space.id)
      return space
    },

    async renameSpace(space: Space, name: string) {
      const state = await loadSpaces()
      if (spaceNameProblem(state, name, space.id)) return
      await updateSpaces((current) => renameSpace(current, space.id, name))
      await renameSpaceGroups(space.name, name.trim())
    },

    setIcon: (spaceId: string, icon: SpaceIcon) =>
      updateSpaces((state) => setSpaceIcon(state, spaceId, icon)),
    moveSpace: (spaceId: string, delta: -1 | 1) =>
      updateSpaces((state) => moveSpace(state, spaceId, delta)),

    /**
     * Deletes a space. Its tabs stay open and leave the group; when it is the
     * space on screen, the window moves to another space first.
     */
    async deleteSpace(space: Space) {
      const state = await loadSpaces()
      if (state.spaces.length <= 1) return
      const shown = await windowSpaceId(windowId, state)
      if (shown === space.id) {
        const next = state.spaces.find((candidate) => candidate.id !== space.id)
        if (next) await switchSpace(windowId, state, next.id)
      }
      await releaseSpaceTabs(space)
      await updateSpaces((current) => removeSpace(current, space.id))
    },

    /** Opens an archived tab in the space on screen and takes it off the list. */
    async restore(entry: ArchivedTab) {
      await openInSpace(windowId, await shownSpace(), entry.url)
      await updateArchive((archive) =>
        archive.filter((candidate) => candidate.id !== entry.id),
      )
    },
    clearArchive: () => updateArchive(() => []),
    setSpaceColor: (spaceId: string, color: SpaceColor | null) =>
      updateSpaces((state) => setSpaceColor(state, spaceId, color)),
    setAutoArchive: (after: AutoArchiveAfter) =>
      updateSpaces((state) => setAutoArchive(state, after)),
  }
}

export type SpacesActions = ReturnType<typeof spacesActions>
