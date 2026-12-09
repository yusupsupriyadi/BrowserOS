/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { FileText, Link, Pencil, Trash2 } from 'lucide-react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import type { PinnedFolder } from '@/modules/spaces/spaces.types'
import { SidebarRowMenu } from './sidebar-rows'

/**
 * The "…" menu of a pinned folder: rename it, copy its pages as links or a
 * Markdown list (nothing to copy in an empty folder), or delete it while its
 * tabs stay pinned.
 */
export function FolderRowMenu({
  folder,
  spaceId,
  empty,
  actions,
  onRename,
}: {
  folder: PinnedFolder
  spaceId: string
  empty: boolean
  actions: SpacesActions
  onRename: () => void
}) {
  return (
    <SidebarRowMenu label={`More for the ${folder.name} folder`}>
      <DropdownMenuItem onClick={onRename}>
        <Pencil aria-hidden />
        Rename folder
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={empty}
        onClick={() =>
          void actions.copyFolderLinks(spaceId, folder.id, 'plain')
        }
      >
        <Link aria-hidden />
        Copy links
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={empty}
        onClick={() =>
          void actions.copyFolderLinks(spaceId, folder.id, 'markdown')
        }
      >
        <FileText aria-hidden />
        Copy links as Markdown
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => void actions.unpin(spaceId, folder.id)}>
        <Trash2 aria-hidden />
        Delete folder, keep its tabs
      </DropdownMenuItem>
    </SidebarRowMenu>
  )
}
