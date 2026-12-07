/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { urlKey } from '@/modules/spaces/spaces.model'
import type { Favorite } from '@/modules/spaces/spaces.types'
import { PageIcon } from './sidebar-rows'

/**
 * The favourites at the top of the sidebar (design page 07, "Situs
 * tersemat"): four tiles a row, 52 by 44 with radius 8 on the card surface,
 * the same in every space. The tile whose page is on screen gets the moss
 * ring; the small cross removes a favourite.
 */
export function FavoritesGrid({
  favorites,
  activeUrl,
  onOpen,
  onRemove,
}: {
  favorites: readonly Favorite[]
  activeUrl?: string
  onOpen: (favorite: Favorite) => void
  onRemove: (favorite: Favorite) => void
}) {
  if (favorites.length === 0) return null
  const activeKey = activeUrl ? urlKey(activeUrl) : null
  return (
    <ul aria-label="Favorites" className="grid grid-cols-4 gap-1.5">
      {favorites.map((favorite) => {
        const active = activeKey !== null && urlKey(favorite.url) === activeKey
        return (
          <li key={favorite.id} className="group/tile relative">
            <button
              type="button"
              onClick={() => onOpen(favorite)}
              aria-label={favorite.title}
              aria-current={active ? 'page' : undefined}
              title={favorite.title}
              className={cn(
                'grid h-11 w-full cursor-pointer place-items-center rounded-lg bg-card outline-none transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring',
                active && 'ring-2 ring-primary',
              )}
            >
              <PageIcon url={favorite.url} />
            </button>
            <button
              type="button"
              onClick={() => onRemove(favorite)}
              aria-label={`Remove ${favorite.title} from favorites`}
              title="Remove from favorites"
              className="absolute -top-1 -right-1 grid size-4 cursor-pointer place-items-center rounded-full border border-sidebar-border bg-card text-muted-foreground opacity-0 outline-none transition-opacity hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/tile:opacity-100"
            >
              <X aria-hidden className="size-2.5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
