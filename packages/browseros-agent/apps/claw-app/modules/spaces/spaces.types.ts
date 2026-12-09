/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The data behind Spaces, GoatBrowser's Arc-like sidebar. A space is a named
 * set of tabs: in the window it is one Chrome tab group titled with the
 * space's name, so the tabs keep working with everything else that reads tab
 * groups. What a group cannot hold (the space's icon, its pinned tabs and
 * folders, the favourites shared by every space, closed tabs) lives in
 * extension storage as the shapes below.
 */

/** Icons a space can wear, drawn from lucide (the icon set claw-app uses). */
export const SPACE_ICONS = [
  'user',
  'briefcase',
  'book-open',
  'house',
  'star',
  'code',
  'heart',
  'plane',
  'shopping-bag',
  'music',
  'leaf',
  'coffee',
] as const

export type SpaceIcon = (typeof SPACE_ICONS)[number]

/**
 * Colours a space can give its window. GoatBrowser blends the colour lightly
 * into the window frame (12 % light, 16 % dark); each preset keeps text at
 * 4.5:1 or better on the tinted frame.
 */
export const SPACE_COLORS = {
  moss: '#3F6B3A',
  sky: '#2F6FAE',
  plum: '#7A4A8C',
  rose: '#B4475E',
  amber: '#B07A1E',
  teal: '#2B7A78',
  slate: '#4A5568',
} as const

export type SpaceColor = keyof typeof SPACE_COLORS

export interface Space {
  id: string
  name: string
  icon: SpaceIcon
  /** The window colour while this space is shown; none keeps the stone frame. */
  color?: SpaceColor
}

/** A page kept in a space even when its tab is closed, as Arc's pinned tabs. */
export interface PinnedTab {
  kind: 'tab'
  id: string
  title: string
  url: string
  /** The folder it sits in, or none at the top of the pinned list. */
  folderId?: string
}

export interface PinnedFolder {
  kind: 'folder'
  id: string
  name: string
  open: boolean
}

export type PinnedEntry = PinnedTab | PinnedFolder

/** A site in the grid at the top of the sidebar, the same in every space. */
export interface Favorite {
  id: string
  title: string
  url: string
}

/**
 * How long a tab may sit unused before the background closes it into the
 * archive, as Arc does; "never" turns that off.
 */
export const AUTO_ARCHIVE_AFTER = ['12h', '24h', '7d', '30d', 'never'] as const

export type AutoArchiveAfter = (typeof AUTO_ARCHIVE_AFTER)[number]

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

export const AUTO_ARCHIVE_MS: Record<
  Exclude<AutoArchiveAfter, 'never'>,
  number
> = {
  '12h': 12 * HOUR_MS,
  '24h': DAY_MS,
  '7d': 7 * DAY_MS,
  '30d': 30 * DAY_MS,
}

export const DEFAULT_AUTO_ARCHIVE: AutoArchiveAfter = '12h'

export interface SpacesState {
  version: 1
  /**
   * Off until the person first opens the sidebar. While off, the background
   * leaves new tabs alone, so installing the extension changes nothing in the
   * tab strip by itself.
   */
  enabled: boolean
  spaces: Space[]
  /** The space a window shows when it has not picked one yet. */
  lastSpaceId: string
  favorites: Favorite[]
  /** Pinned tabs and folders by space id, in the order they are listed. */
  pinned: Record<string, PinnedEntry[]>
  autoArchive: AutoArchiveAfter
}

/** A tab closed inside a space, kept so it can be opened again. */
export interface ArchivedTab {
  id: string
  title: string
  url: string
  /** The space it was closed in, by name, since spaces can be deleted. */
  spaceName: string | null
  closedAt: number
}

export const MAX_SPACES = 9
export const MAX_FAVORITES = 12
export const MAX_ARCHIVED = 100
export const MAX_NAME_LENGTH = 32
