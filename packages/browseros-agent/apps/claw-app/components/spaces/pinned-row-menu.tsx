/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  Folder,
  FolderOutput,
  FolderPlus,
  Pencil,
  Pin,
  PinOff,
  Star,
  Undo2,
} from 'lucide-react'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import type { PinnedFolder, Space } from '@/modules/spaces/spaces.types'
import type { PinnedRowView } from '@/modules/spaces/spaces.view'
import { SidebarRowMenu } from './sidebar-rows'

/**
 * The "…" menu of a pinned tab. When the pin's own tab has left the pinned
 * page, it offers Arc's two ways back: return the tab to the pinned page, or
 * make the page the tab is on now the pinned one.
 */
export function PinnedRowMenu({
  row,
  space,
  folders,
  actions,
  onRename,
  onMoveToNewFolder,
}: {
  row: PinnedRowView
  space: Space
  folders: readonly PinnedFolder[]
  actions: SpacesActions
  onRename: () => void
  onMoveToNewFolder: () => void
}) {
  const { pinned, tab, wandered } = row
  const currentUrl = tab?.url ?? ''
  return (
    <SidebarRowMenu label={`More for ${pinned.title}`}>
      {wandered && typeof tab?.id === 'number' ? (
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() =>
              void actions.backToPinned(tab.id as number, pinned.url)
            }
          >
            <Undo2 aria-hidden />
            Back to pinned page
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!/^https?:/.test(currentUrl)}
            onClick={() =>
              void actions.replacePinnedUrl(space.id, pinned.id, currentUrl)
            }
          >
            <Pin aria-hidden />
            Pin this page here
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </DropdownMenuGroup>
      ) : null}
      <DropdownMenuItem onClick={onRename}>
        <Pencil aria-hidden />
        Rename
      </DropdownMenuItem>
      <DropdownMenuItem onClick={onMoveToNewFolder}>
        <FolderPlus aria-hidden />
        Move to new folder
      </DropdownMenuItem>
      {folders.length > 0 ? (
        <DropdownMenuGroup>
          <DropdownMenuLabel>Move to folder</DropdownMenuLabel>
          {folders.map((folder) => (
            <DropdownMenuItem
              key={folder.id}
              disabled={pinned.folderId === folder.id}
              onClick={() =>
                void actions.moveToFolder(space.id, pinned.id, folder.id)
              }
            >
              <Folder aria-hidden />
              {folder.name}
            </DropdownMenuItem>
          ))}
          {pinned.folderId ? (
            <DropdownMenuItem
              onClick={() =>
                void actions.moveToFolder(space.id, pinned.id, null)
              }
            >
              <FolderOutput aria-hidden />
              Out of the folder
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
        </DropdownMenuGroup>
      ) : null}
      <DropdownMenuItem
        onClick={() =>
          void actions.addFavoritePage({ title: pinned.title, url: pinned.url })
        }
      >
        <Star aria-hidden />
        Add to favorites
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => void actions.unpin(space.id, pinned.id)}>
        <PinOff aria-hidden />
        Unpin
      </DropdownMenuItem>
    </SidebarRowMenu>
  )
}
