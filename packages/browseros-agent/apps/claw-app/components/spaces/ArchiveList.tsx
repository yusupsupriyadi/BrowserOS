/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Archive } from 'lucide-react'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import type { ArchivedTab } from '@/modules/spaces/spaces.types'
import { taskWhen } from '@/screens/audit/audit.helpers'
import { PageIcon, SidebarRow } from './sidebar-rows'

/**
 * Tabs closed in a space, newest first (Arc's archive). Choosing one opens it
 * again in the space on screen and takes it off the list.
 */
export function ArchiveList({
  archive,
  onRestore,
  onClear,
}: {
  archive: readonly ArchivedTab[]
  onRestore: (entry: ArchivedTab) => void
  onClear: () => void
}) {
  const now = Date.now()
  return (
    <section aria-labelledby="archive-heading" className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-1.5">
        <h2
          id="archive-heading"
          className="font-semibold text-[12px] text-muted-foreground leading-4"
        >
          Archive
        </h2>
        {archive.length > 0 ? (
          <button type="button" onClick={onClear} className={TEXT_LINK_CLASS}>
            Clear
          </button>
        ) : null}
      </div>
      {archive.length === 0 ? (
        <div className="flex flex-col items-start gap-2 px-2 py-2">
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-full bg-accent-tint text-accent-ink"
          >
            <Archive className="size-4" />
          </span>
          <p className="font-semibold text-[13px] text-foreground leading-5">
            Nothing closed yet
          </p>
          <p className="text-[13px] text-muted-foreground leading-5">
            Tabs you close in a space wait here, so you can open them again.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col">
          {archive.map((entry) => (
            <SidebarRow
              key={entry.id}
              icon={<PageIcon url={entry.url} />}
              label={entry.title}
              aria-label={`Open ${entry.title} again`}
              onActivate={() => onRestore(entry)}
              trailing={taskWhen(entry.closedAt, now)}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
