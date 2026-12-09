/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Edits to pinned tabs and folders added for Arc's tab housekeeping. They sit
 * apart from spaces.model.ts, which holds the core state rules, and build on
 * its updatePinned so every edit keeps the same guard against unknown spaces.
 */

import { addFolder, moveToFolder, updatePinned } from './spaces.model'
import type { PinnedTab, SpacesState } from './spaces.types'

const isWebUrl = (url: string): boolean => {
  try {
    const { protocol } = new URL(url)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Points a pinned tab at a new page, as Arc's "replace pinned URL". Only web
 * pages qualify: a pin is reopened by URL, and other schemes would either fail
 * to open or run script.
 */
export function replacePinnedUrl(
  state: SpacesState,
  spaceId: string,
  id: string,
  url: string,
): SpacesState {
  if (!isWebUrl(url)) return state
  return updatePinned(state, spaceId, (list) =>
    list.map((entry) =>
      entry.kind === 'tab' && entry.id === id ? { ...entry, url } : entry,
    ),
  )
}

/** Opens or closes every folder in a space, as Arc's expand or collapse all. */
export function setAllFolders(
  state: SpacesState,
  spaceId: string,
  open: boolean,
): SpacesState {
  return updatePinned(state, spaceId, (list) =>
    list.map((entry) => (entry.kind === 'folder' ? { ...entry, open } : entry)),
  )
}

/**
 * A folder's pinned pages as text for the clipboard, in list order: one
 * address per line, or a Markdown list of titled links. An empty folder gives
 * an empty string, so the menu can tell there is nothing to copy.
 */
export function folderLinks(
  state: SpacesState,
  spaceId: string,
  folderId: string,
  format: 'plain' | 'markdown',
): string {
  return (state.pinned[spaceId] ?? [])
    .filter(
      (entry): entry is PinnedTab =>
        entry.kind === 'tab' && entry.folderId === folderId,
    )
    .map((entry) =>
      format === 'plain' ? entry.url : `- [${entry.title}](${entry.url})`,
    )
    .join('\n')
}

/** Puts one pinned tab in a new folder and returns the folder for renaming. */
export function moveToNewFolder(
  state: SpacesState,
  spaceId: string,
  pinnedId: string,
): { state: SpacesState; folderId: string } {
  const made = addFolder(state, spaceId)
  return {
    folderId: made.folder.id,
    state: moveToFolder(made.state, spaceId, pinnedId, made.folder.id),
  }
}
