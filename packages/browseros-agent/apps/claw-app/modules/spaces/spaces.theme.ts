/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A space's colour, and which colour each window wears. GoatBrowser tints a
 * window frame through chrome.browserOS.setWindowAccent; the background keeps
 * every window in step with the space it shows.
 */

import { setWindowAccent } from '@/modules/command-bar/browser-os'
import { spaceById } from './spaces.model'
import { loadSpaces, WINDOW_SPACE_KEY } from './spaces.storage'
import { SPACE_COLORS, type SpaceColor, type SpacesState } from './spaces.types'

export function setSpaceColor(
  state: SpacesState,
  id: string,
  color: SpaceColor | null,
): SpacesState {
  return {
    ...state,
    spaces: state.spaces.map((space) => {
      if (space.id !== id) return space
      const { color: _old, ...rest } = space
      return color ? { ...rest, color } : rest
    }),
  }
}

/**
 * The accent for each window: its space's colour as #RRGGBB, or "" for none.
 * A window without a valid pick shows the last space used, as the sidebar
 * does.
 */
export function windowAccents(
  state: SpacesState,
  picks: Readonly<Record<string, string>>,
  windowIds: readonly number[],
): Record<number, string> {
  const accents: Record<number, string> = {}
  for (const windowId of windowIds) {
    const space =
      spaceById(state, picks[String(windowId)] ?? '') ??
      spaceById(state, state.lastSpaceId)
    accents[windowId] = space?.color ? SPACE_COLORS[space.color] : ''
  }
  return accents
}

/** Paints every normal window with its space's colour. */
export async function applyWindowAccents() {
  const [state, stored, windows] = await Promise.all([
    loadSpaces(),
    chrome.storage.session.get(WINDOW_SPACE_KEY),
    chrome.windows.getAll({ windowTypes: ['normal'] }),
  ])
  if (!state.enabled) return
  const picks = (stored[WINDOW_SPACE_KEY] ?? {}) as Record<string, string>
  const ids = windows.flatMap((win) =>
    typeof win.id === 'number' ? [win.id] : [],
  )
  const accents = windowAccents(state, picks, ids)
  await Promise.all(
    ids.map((windowId) => setWindowAccent(windowId, accents[windowId] ?? '')),
  )
}
