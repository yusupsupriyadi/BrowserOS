/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderOpen,
  FolderOutput,
  FolderPlus,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Star,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import { spaceNameProblem } from '@/modules/spaces/spaces.model'
import {
  SPACE_ICONS,
  type SpaceIcon,
  type SpacesState,
} from '@/modules/spaces/spaces.types'
import type { PinnedRowView, SidebarView } from '@/modules/spaces/spaces.view'
import { tabLabel } from '@/modules/spaces/spaces.view'
import {
  CloseButton,
  PageIcon,
  RenameField,
  SidebarRow,
  SidebarRowMenu,
} from './sidebar-rows'
import { SPACE_ICON_COMPONENTS, SPACE_ICON_LABELS } from './space-icons'

type Tab = chrome.tabs.Tab

/**
 * The space on screen (design page 07, "Sidebar"): its name, its pinned tabs
 * and folders, a rule, New Tab, then the tabs open in it. Pinned pages stay
 * listed when their tab closes; a pinned page with an open tab is drawn as
 * that tab.
 */
export function SpaceSection({
  state,
  view,
  actions,
  onDeleteSpace,
}: {
  state: SpacesState
  view: SidebarView
  actions: SpacesActions
  onDeleteSpace: () => void
}) {
  const { space } = view
  const [renaming, setRenaming] = useState<string | null>(null)
  const otherSpaces = state.spaces.filter((s) => s.id !== space.id)
  const folders = view.pinned.flatMap((node) =>
    node.kind === 'folder' ? [node.folder] : [],
  )
  const SpaceGlyph = SPACE_ICON_COMPONENTS[space.icon]
  const index = state.spaces.findIndex((s) => s.id === space.id)

  const pinnedRow = (row: PinnedRowView, nested: boolean) => {
    const { pinned, tab } = row
    const editing = renaming === pinned.id
    return (
      <SidebarRow
        key={pinned.id}
        className={nested ? 'ml-4' : undefined}
        icon={<PageIcon url={pinned.url} favIconUrl={tab?.favIconUrl} />}
        label={pinned.title}
        active={!!tab?.active}
        onActivate={() => void actions.openPinned(pinned.url, tab?.id)}
        editing={
          editing ? (
            <RenameField
              value={pinned.title}
              label="Pinned tab name"
              icon={<PageIcon url={pinned.url} favIconUrl={tab?.favIconUrl} />}
              onSave={(name) => {
                setRenaming(null)
                void actions.renamePinned(space.id, pinned.id, name)
              }}
              onCancel={() => setRenaming(null)}
            />
          ) : undefined
        }
        actions={
          <>
            <SidebarRowMenu label={`More for ${pinned.title}`}>
              <DropdownMenuItem onClick={() => setRenaming(pinned.id)}>
                <Pencil aria-hidden />
                Rename
              </DropdownMenuItem>
              {folders.length > 0 ? (
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Move to folder</DropdownMenuLabel>
                  {folders.map((folder) => (
                    <DropdownMenuItem
                      key={folder.id}
                      disabled={pinned.folderId === folder.id}
                      onClick={() =>
                        void actions.moveToFolder(
                          space.id,
                          pinned.id,
                          folder.id,
                        )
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
                  void actions.addFavoritePage({
                    title: pinned.title,
                    url: pinned.url,
                  })
                }
              >
                <Star aria-hidden />
                Add to favorites
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void actions.unpin(space.id, pinned.id)}
              >
                <PinOff aria-hidden />
                Unpin
              </DropdownMenuItem>
            </SidebarRowMenu>
            {typeof tab?.id === 'number' ? (
              <CloseButton
                label={`Close ${pinned.title}, keep it pinned`}
                onClick={() => void actions.closeTab(tab.id as number)}
              />
            ) : null}
          </>
        }
      />
    )
  }

  const tabRow = (tab: Tab) => {
    const label = tabLabel(tab)
    const tabId = tab.id as number
    return (
      <SidebarRow
        key={tabId}
        icon={
          <PageIcon
            url={tab.url ?? tab.pendingUrl}
            favIconUrl={tab.favIconUrl}
          />
        }
        label={label}
        active={!!tab.active}
        onActivate={() => void actions.activateTab(tabId)}
        actions={
          <>
            <SidebarRowMenu label={`More for ${label}`}>
              <DropdownMenuItem
                onClick={() => void actions.pinTab(space.id, tab)}
                disabled={!tab.url?.startsWith('http')}
              >
                <Pin aria-hidden />
                Pin to {space.name}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void actions.addFavorite(tab)}
                disabled={!tab.url?.startsWith('http')}
              >
                <Star aria-hidden />
                Add to favorites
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
            <CloseButton
              label={`Close ${label}`}
              onClick={() => void actions.closeTab(tabId)}
            />
          </>
        }
      />
    )
  }

  return (
    <section aria-labelledby="space-heading" className="flex flex-col">
      <div className="group/space flex h-8 items-center gap-2 pr-1 pl-2.5">
        {renaming === space.id ? (
          <ul className="flex h-8 min-w-0 flex-1">
            <li className="flex min-w-0 flex-1">
              <RenameField
                value={space.name}
                label="Space name"
                problem={(name) => spaceNameProblem(state, name, space.id)}
                onSave={(name) => {
                  setRenaming(null)
                  void actions.renameSpace(space, name)
                }}
                onCancel={() => setRenaming(null)}
              />
            </li>
          </ul>
        ) : (
          <>
            <SpaceGlyph aria-hidden className="size-3 text-muted-foreground" />
            <h2
              id="space-heading"
              className="min-w-0 flex-1 truncate font-semibold text-[12px] text-muted-foreground leading-4"
            >
              {space.name}
            </h2>
            <span className="opacity-0 transition-opacity focus-within:opacity-100 group-hover/space:opacity-100 has-[[data-popup-open]]:opacity-100">
              <SidebarRowMenu label={`More for the ${space.name} space`}>
                <DropdownMenuItem onClick={() => setRenaming(space.id)}>
                  <Pencil aria-hidden />
                  Rename space
                </DropdownMenuItem>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Icon</DropdownMenuLabel>
                  {/* A grid inside the menu, not a submenu: the side panel is
                      too narrow for a submenu to open beside its parent. */}
                  <DropdownMenuRadioGroup
                    value={space.icon}
                    onValueChange={(value) =>
                      void actions.setIcon(space.id, value as SpaceIcon)
                    }
                    className="grid grid-cols-6 gap-0.5 px-1 pb-1"
                  >
                    {SPACE_ICONS.map((icon) => {
                      const Glyph = SPACE_ICON_COMPONENTS[icon]
                      return (
                        <DropdownMenuRadioItem
                          key={icon}
                          value={icon}
                          aria-label={SPACE_ICON_LABELS[icon]}
                          title={SPACE_ICON_LABELS[icon]}
                          className="size-7 justify-center p-0 data-checked:bg-accent-tint data-checked:text-accent-ink [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
                        >
                          <Glyph aria-hidden />
                        </DropdownMenuRadioItem>
                      )
                    })}
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    void actions
                      .addFolder(space.id)
                      .then((id) => setRenaming(id))
                  }
                >
                  <FolderPlus aria-hidden />
                  New folder
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={index <= 0}
                  onClick={() => void actions.moveSpace(space.id, -1)}
                >
                  <ChevronLeft aria-hidden />
                  Move left
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={index >= state.spaces.length - 1}
                  onClick={() => void actions.moveSpace(space.id, 1)}
                >
                  <ChevronRight aria-hidden />
                  Move right
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {/* Red words, not the kit's destructive variant: the menu's
                    glass surface forces that variant to a pale ink. */}
                <DropdownMenuItem
                  disabled={state.spaces.length <= 1}
                  onClick={onDeleteSpace}
                  className="text-red-ink focus:text-red-ink [&_svg]:text-red-ink"
                >
                  <Trash2 aria-hidden />
                  Delete space…
                </DropdownMenuItem>
              </SidebarRowMenu>
            </span>
          </>
        )}
      </div>

      {view.pinned.length > 0 ? (
        <ul aria-label={`Pinned in ${space.name}`} className="flex flex-col">
          {view.pinned.map((node) => {
            if (node.kind === 'tab') return pinnedRow(node, false)
            const { folder, rows } = node
            const FolderIcon = folder.open ? FolderOpen : Folder
            return [
              <SidebarRow
                key={folder.id}
                icon={<FolderIcon className="size-4 text-muted-foreground" />}
                label={folder.name}
                aria-expanded={folder.open}
                onActivate={() =>
                  void actions.toggleFolder(space.id, folder.id)
                }
                editing={
                  renaming === folder.id ? (
                    <RenameField
                      value={folder.name}
                      label="Folder name"
                      icon={
                        <FolderIcon className="size-4 text-muted-foreground" />
                      }
                      onSave={(name) => {
                        setRenaming(null)
                        void actions.renamePinned(space.id, folder.id, name)
                      }}
                      onCancel={() => setRenaming(null)}
                    />
                  ) : undefined
                }
                actions={
                  <SidebarRowMenu label={`More for the ${folder.name} folder`}>
                    <DropdownMenuItem onClick={() => setRenaming(folder.id)}>
                      <Pencil aria-hidden />
                      Rename folder
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => void actions.unpin(space.id, folder.id)}
                    >
                      <Trash2 aria-hidden />
                      Delete folder, keep its tabs
                    </DropdownMenuItem>
                  </SidebarRowMenu>
                }
              />,
              ...(folder.open ? rows.map((row) => pinnedRow(row, true)) : []),
            ]
          })}
        </ul>
      ) : null}

      <div aria-hidden className="mx-2 my-2 h-px bg-sidebar-border" />

      <ul aria-label={`Open in ${space.name}`} className="flex flex-col">
        <SidebarRow
          icon={<Plus className="size-4 text-muted-foreground" />}
          label="New Tab"
          muted
          onActivate={() => void actions.newTab()}
        />
        {view.tabs.map(tabRow)}
      </ul>
    </section>
  )
}
