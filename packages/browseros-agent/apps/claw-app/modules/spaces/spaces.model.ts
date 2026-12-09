/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pure edits to the stored Spaces state. Every function returns a new state
 * and never touches Chrome, so the sidebar and the background can share them
 * and the rules (unique names, at least one space, limits) are tested once.
 */

import {
  type ArchivedTab,
  AUTO_ARCHIVE_AFTER,
  type AutoArchiveAfter,
  DEFAULT_AUTO_ARCHIVE,
  type Favorite,
  MAX_ARCHIVED,
  MAX_FAVORITES,
  MAX_NAME_LENGTH,
  MAX_SPACES,
  type PinnedEntry,
  type PinnedFolder,
  type PinnedTab,
  SPACE_COLORS,
  SPACE_ICONS,
  type Space,
  type SpaceColor,
  type SpaceIcon,
  type SpacesState,
} from './spaces.types'

const newId = () => crypto.randomUUID()

export function createDefaultState(): SpacesState {
  const personal: Space = { id: newId(), name: 'Personal', icon: 'user' }
  return {
    version: 1,
    enabled: false,
    spaces: [personal],
    lastSpaceId: personal.id,
    favorites: [],
    pinned: { [personal.id]: [] },
    autoArchive: DEFAULT_AUTO_ARCHIVE,
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0

function parseSpace(value: unknown): Space | null {
  if (!isObject(value) || !isText(value.id) || !isText(value.name)) return null
  const icon = SPACE_ICONS.includes(value.icon as SpaceIcon)
    ? (value.icon as SpaceIcon)
    : 'user'
  const color =
    typeof value.color === 'string' && value.color in SPACE_COLORS
      ? (value.color as SpaceColor)
      : undefined
  return color
    ? { id: value.id, name: value.name, icon, color }
    : { id: value.id, name: value.name, icon }
}

function parsePinned(value: unknown): PinnedEntry | null {
  if (!isObject(value) || !isText(value.id)) return null
  if (value.kind === 'folder' && isText(value.name)) {
    return {
      kind: 'folder',
      id: value.id,
      name: value.name,
      open: !!value.open,
    }
  }
  if (value.kind === 'tab' && isText(value.url)) {
    return {
      kind: 'tab',
      id: value.id,
      url: value.url,
      title: isText(value.title) ? value.title : value.url,
      ...(isText(value.folderId) ? { folderId: value.folderId } : {}),
    }
  }
  return null
}

function parseFavorite(value: unknown): Favorite | null {
  if (!isObject(value) || !isText(value.id) || !isText(value.url)) return null
  return {
    id: value.id,
    url: value.url,
    title: isText(value.title) ? value.title : value.url,
  }
}

/**
 * Reads what storage holds, dropping anything malformed instead of failing:
 * a broken entry must not cost the person every other space.
 */
export function parseState(raw: unknown): SpacesState {
  if (!isObject(raw) || raw.version !== 1 || !Array.isArray(raw.spaces)) {
    return createDefaultState()
  }
  const spaces = raw.spaces
    .map(parseSpace)
    .filter((space): space is Space => space !== null)
    .slice(0, MAX_SPACES)
  if (spaces.length === 0) return createDefaultState()
  const pinnedRaw = isObject(raw.pinned) ? raw.pinned : {}
  const pinned: Record<string, PinnedEntry[]> = {}
  for (const space of spaces) {
    const list = Array.isArray(pinnedRaw[space.id]) ? pinnedRaw[space.id] : []
    pinned[space.id] = (list as unknown[])
      .map(parsePinned)
      .filter((entry): entry is PinnedEntry => entry !== null)
  }
  const favorites = (Array.isArray(raw.favorites) ? raw.favorites : [])
    .map(parseFavorite)
    .filter((favorite): favorite is Favorite => favorite !== null)
    .slice(0, MAX_FAVORITES)
  const lastSpaceId = spaces.some((space) => space.id === raw.lastSpaceId)
    ? (raw.lastSpaceId as string)
    : spaces[0].id
  return {
    version: 1,
    enabled: raw.enabled === true,
    spaces,
    lastSpaceId,
    favorites,
    pinned,
    autoArchive: AUTO_ARCHIVE_AFTER.includes(
      raw.autoArchive as AutoArchiveAfter,
    )
      ? (raw.autoArchive as AutoArchiveAfter)
      : DEFAULT_AUTO_ARCHIVE,
  }
}

/** The same page for matching: no fragment, no trailing slash on the path. */
export function urlKey(url: string): string {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    const path = parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${path}${parsed.search}`
  } catch {
    return url
  }
}

/** Why a space name cannot be used, or null when it can. */
export function spaceNameProblem(
  state: SpacesState,
  name: string,
  exceptId?: string,
): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give the space a name.'
  if (trimmed.length > MAX_NAME_LENGTH) {
    return `Keep it to ${MAX_NAME_LENGTH} characters.`
  }
  const taken = state.spaces.some(
    (space) =>
      space.id !== exceptId &&
      space.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase(),
  )
  return taken ? 'Another space already has this name.' : null
}

export function spaceById(state: SpacesState, id: string): Space | undefined {
  return state.spaces.find((space) => space.id === id)
}

/** "Space 2", "Space 3": the first free name, and an icon not yet in use. */
export function addSpace(
  state: SpacesState,
  draft: { name?: string; icon?: SpaceIcon } = {},
): { state: SpacesState; space: Space | null } {
  if (state.spaces.length >= MAX_SPACES) return { state, space: null }
  let name = draft.name?.trim() ?? ''
  if (!name || spaceNameProblem(state, name)) {
    let n = state.spaces.length + 1
    while (spaceNameProblem(state, `Space ${n}`)) n++
    name = `Space ${n}`
  }
  const used = new Set(state.spaces.map((space) => space.icon))
  const icon =
    draft.icon ??
    SPACE_ICONS.find((candidate) => !used.has(candidate)) ??
    'star'
  const space: Space = { id: newId(), name, icon }
  return {
    space,
    state: {
      ...state,
      spaces: [...state.spaces, space],
      pinned: { ...state.pinned, [space.id]: [] },
    },
  }
}

export function renameSpace(
  state: SpacesState,
  id: string,
  name: string,
): SpacesState {
  if (spaceNameProblem(state, name, id)) return state
  return {
    ...state,
    spaces: state.spaces.map((space) =>
      space.id === id ? { ...space, name: name.trim() } : space,
    ),
  }
}

export function setSpaceIcon(
  state: SpacesState,
  id: string,
  icon: SpaceIcon,
): SpacesState {
  return {
    ...state,
    spaces: state.spaces.map((space) =>
      space.id === id ? { ...space, icon } : space,
    ),
  }
}

/** Removes a space and its pinned list; the last space always stays. */
export function removeSpace(state: SpacesState, id: string): SpacesState {
  if (state.spaces.length <= 1) return state
  const spaces = state.spaces.filter((space) => space.id !== id)
  if (spaces.length === state.spaces.length) return state
  const { [id]: _removed, ...pinned } = state.pinned
  return {
    ...state,
    spaces,
    pinned,
    lastSpaceId: state.lastSpaceId === id ? spaces[0].id : state.lastSpaceId,
  }
}

/** Moves a space one place left (-1) or right (+1) in the switcher. */
export function moveSpace(
  state: SpacesState,
  id: string,
  delta: -1 | 1,
): SpacesState {
  const index = state.spaces.findIndex((space) => space.id === id)
  const target = index + delta
  if (index === -1 || target < 0 || target >= state.spaces.length) return state
  const spaces = [...state.spaces]
  const [moved] = spaces.splice(index, 1)
  spaces.splice(target, 0, moved)
  return { ...state, spaces }
}

export function addFavorite(
  state: SpacesState,
  page: { title: string; url: string },
): SpacesState {
  const key = urlKey(page.url)
  if (state.favorites.some((favorite) => urlKey(favorite.url) === key)) {
    return state
  }
  if (state.favorites.length >= MAX_FAVORITES) return state
  return {
    ...state,
    favorites: [
      ...state.favorites,
      { id: newId(), title: page.title || page.url, url: page.url },
    ],
  }
}

export function removeFavorite(state: SpacesState, id: string): SpacesState {
  return {
    ...state,
    favorites: state.favorites.filter((favorite) => favorite.id !== id),
  }
}

/** Applies an edit to one space's pinned list; unknown spaces are left alone. */
export function updatePinned(
  state: SpacesState,
  spaceId: string,
  edit: (list: PinnedEntry[]) => PinnedEntry[],
): SpacesState {
  if (!spaceById(state, spaceId)) return state
  return {
    ...state,
    pinned: { ...state.pinned, [spaceId]: edit(state.pinned[spaceId] ?? []) },
  }
}

export function isPinnedUrl(
  state: SpacesState,
  spaceId: string,
  url: string,
): boolean {
  const key = urlKey(url)
  return (state.pinned[spaceId] ?? []).some(
    (entry) => entry.kind === 'tab' && urlKey(entry.url) === key,
  )
}

export function pinTab(
  state: SpacesState,
  spaceId: string,
  page: { title: string; url: string },
): SpacesState {
  if (isPinnedUrl(state, spaceId, page.url)) return state
  const entry: PinnedTab = {
    kind: 'tab',
    id: newId(),
    title: page.title || page.url,
    url: page.url,
  }
  return updatePinned(state, spaceId, (list) => [...list, entry])
}

/** Unpins a tab, or removes a folder and lifts its tabs to the top level. */
export function unpin(
  state: SpacesState,
  spaceId: string,
  id: string,
): SpacesState {
  return updatePinned(state, spaceId, (list) =>
    list
      .filter((entry) => entry.id !== id)
      .map((entry) =>
        entry.kind === 'tab' && entry.folderId === id
          ? { kind: 'tab', id: entry.id, title: entry.title, url: entry.url }
          : entry,
      ),
  )
}

export function addFolder(
  state: SpacesState,
  spaceId: string,
  name = 'New folder',
): { state: SpacesState; folder: PinnedFolder } {
  const folder: PinnedFolder = {
    kind: 'folder',
    id: newId(),
    name: name.trim() || 'New folder',
    open: true,
  }
  return {
    folder,
    state: updatePinned(state, spaceId, (list) => [folder, ...list]),
  }
}

/** Renames a folder or a pinned tab; an empty name keeps the old one. */
export function renamePinned(
  state: SpacesState,
  spaceId: string,
  id: string,
  name: string,
): SpacesState {
  const trimmed = name.trim().slice(0, 80)
  if (!trimmed) return state
  return updatePinned(state, spaceId, (list) =>
    list.map((entry) => {
      if (entry.id !== id) return entry
      return entry.kind === 'folder'
        ? { ...entry, name: trimmed }
        : { ...entry, title: trimmed }
    }),
  )
}

export function toggleFolder(
  state: SpacesState,
  spaceId: string,
  id: string,
): SpacesState {
  return updatePinned(state, spaceId, (list) =>
    list.map((entry) =>
      entry.kind === 'folder' && entry.id === id
        ? { ...entry, open: !entry.open }
        : entry,
    ),
  )
}

export function moveToFolder(
  state: SpacesState,
  spaceId: string,
  id: string,
  folderId: string | null,
): SpacesState {
  return updatePinned(state, spaceId, (list) => {
    const folderExists =
      folderId === null ||
      list.some((entry) => entry.kind === 'folder' && entry.id === folderId)
    if (!folderExists) return list
    return list.map((entry) => {
      if (entry.kind !== 'tab' || entry.id !== id) return entry
      const { folderId: _old, ...rest } = entry
      return folderId ? { ...rest, folderId } : rest
    })
  })
}

/**
 * The pinned list as it is drawn: top-level tabs and folders in order, each
 * folder followed by the tabs inside it. A tab whose folder is gone shows at
 * the top level.
 */
export type PinnedNode = { folder: PinnedFolder; tabs: PinnedTab[] } | PinnedTab

export function pinnedTree(list: readonly PinnedEntry[]): PinnedNode[] {
  const folders = new Set(
    list.filter((entry) => entry.kind === 'folder').map((entry) => entry.id),
  )
  return list.flatMap((entry): PinnedNode[] => {
    if (entry.kind === 'folder') {
      return [
        {
          folder: entry,
          tabs: list.filter(
            (child): child is PinnedTab =>
              child.kind === 'tab' && child.folderId === entry.id,
          ),
        },
      ]
    }
    return entry.folderId && folders.has(entry.folderId) ? [] : [entry]
  })
}

/** Adds a closed tab to the archive, newest first, within the limit. */
export function archiveTab(
  archive: readonly ArchivedTab[],
  tab: Omit<ArchivedTab, 'id'>,
): ArchivedTab[] {
  const key = urlKey(tab.url)
  const rest = archive.filter((entry) => urlKey(entry.url) !== key)
  return [{ id: newId(), ...tab }, ...rest].slice(0, MAX_ARCHIVED)
}

export function parseArchive(raw: unknown): ArchivedTab[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (entry): entry is ArchivedTab =>
        isObject(entry) &&
        isText(entry.id) &&
        isText(entry.url) &&
        typeof entry.closedAt === 'number',
    )
    .map((entry) => ({
      id: entry.id,
      url: entry.url,
      title: isText(entry.title) ? entry.title : entry.url,
      spaceName: isText(entry.spaceName) ? entry.spaceName : null,
      closedAt: entry.closedAt,
    }))
    .slice(0, MAX_ARCHIVED)
}
