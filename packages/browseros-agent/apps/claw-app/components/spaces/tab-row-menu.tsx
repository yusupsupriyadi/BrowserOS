/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ArchiveRestore, Copy, Link, Pencil, Pin, Star } from 'lucide-react'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import type { Space } from '@/modules/spaces/spaces.types'
import { SidebarRowMenu } from './sidebar-rows'
import { SPACE_ICON_COMPONENTS } from './space-icons'

type Tab = chrome.tabs.Tab

/**
 * The "…" menu of a Today tab: keep it (pin, favourite), act on it (rename,
 * duplicate, copy its link), tidy below it, or send it to another space.
 */
export function TabRowMenu({
  tab,
  label,
  space,
  otherSpaces,
  todayTabs,
  actions,
  onRename,
}: {
  tab: Tab
  label: string
  space: Space
  otherSpaces: readonly Space[]
  /** The space's Today tabs in sidebar order, for "archive tabs below". */
  todayTabs: readonly Tab[]
  actions: SpacesActions
  onRename: () => void
}) {
  const tabId = tab.id as number
  const url = tab.url ?? ''
  const isWeb = url.startsWith('http')
  const isLast = todayTabs[todayTabs.length - 1]?.id === tabId
  return (
    <SidebarRowMenu label={`More for ${label}`}>
      <DropdownMenuItem
        onClick={() => void actions.pinTab(space.id, tab)}
        disabled={!isWeb}
      >
        <Pin aria-hidden />
        Pin to {space.name}
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={() => void actions.addFavorite(tab)}
        disabled={!isWeb}
      >
        <Star aria-hidden />
        Add to favorites
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onRename}>
        <Pencil aria-hidden />
        Rename
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => void actions.duplicateTab(tabId)}>
        <Copy aria-hidden />
        Duplicate
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={() => void actions.copyLink(url)}
        disabled={!isWeb}
      >
        <Link aria-hidden />
        Copy link
      </DropdownMenuItem>
      <DropdownMenuItem
        onClick={() => void actions.archiveTabsBelow(tabId, todayTabs)}
        disabled={isLast}
      >
        <ArchiveRestore aria-hidden />
        Archive tabs below
      </DropdownMenuItem>
      {otherSpaces.length > 0 ? (
        <DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Move to space</DropdownMenuLabel>
          {otherSpaces.map((other) => {
            const Glyph = SPACE_ICON_COMPONENTS[other.icon]
            return (
              <DropdownMenuItem
                key={other.id}
                onClick={() => void actions.moveTab(tab, other.id)}
              >
                <Glyph aria-hidden />
                {other.name}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      ) : null}
    </SidebarRowMenu>
  )
}
