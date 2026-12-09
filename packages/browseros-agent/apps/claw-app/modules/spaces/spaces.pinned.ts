/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Edits to pinned tabs and folders added for Arc's tab housekeeping. They sit
 * apart from spaces.model.ts, which holds the core state rules, and build on
 * its updatePinned so every edit keeps the same guard against unknown spaces.
 */

import { updatePinned } from './spaces.model'
import type { SpacesState } from './spaces.types'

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
