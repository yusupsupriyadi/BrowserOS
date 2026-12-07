/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Archive, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MAX_SPACES, type Space } from '@/modules/spaces/spaces.types'
import { SPACE_ICON_COMPONENTS } from './space-icons'

const BAR_BUTTON =
  'grid size-7 cursor-pointer place-items-center rounded-md outline-none transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40'

/**
 * The sidebar's foot (design page 07, "baris bawah"): the archive on the
 * left, one icon per space in the middle with the shown space in the body
 * colour, and a new space on the right. Ctrl plus a number also switches.
 */
export function SpaceBar({
  spaces,
  shownId,
  archiveOpen,
  onToggleArchive,
  onSwitch,
  onCreate,
}: {
  spaces: readonly Space[]
  shownId: string
  archiveOpen: boolean
  onToggleArchive: () => void
  onSwitch: (space: Space) => void
  onCreate: () => void
}) {
  const full = spaces.length >= MAX_SPACES
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-2.5">
      <button
        type="button"
        onClick={onToggleArchive}
        aria-pressed={archiveOpen}
        aria-label="Archive"
        title="Archive: tabs closed in your spaces"
        className={cn(
          BAR_BUTTON,
          archiveOpen ? 'bg-card text-foreground' : 'text-muted-foreground',
        )}
      >
        <Archive aria-hidden className="size-4" />
      </button>
      <nav
        aria-label="Spaces"
        className="flex min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto"
      >
        {spaces.map((space, index) => {
          const Icon = SPACE_ICON_COMPONENTS[space.icon]
          const shown = space.id === shownId
          return (
            <button
              key={space.id}
              type="button"
              onClick={() => onSwitch(space)}
              aria-current={shown ? 'true' : undefined}
              aria-label={space.name}
              title={
                index < 9 ? `${space.name} (Ctrl+${index + 1})` : space.name
              }
              className={cn(
                BAR_BUTTON,
                shown ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              <Icon
                aria-hidden
                className="size-4"
                strokeWidth={shown ? 2.25 : 2}
              />
            </button>
          )
        })}
      </nav>
      <button
        type="button"
        onClick={onCreate}
        disabled={full}
        aria-label="New space"
        title={full ? `Up to ${MAX_SPACES} spaces` : 'New space'}
        className={cn(BAR_BUTTON, 'text-muted-foreground')}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  )
}
