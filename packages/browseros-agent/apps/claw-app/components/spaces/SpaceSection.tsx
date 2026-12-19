/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Folder,
  FolderClosed,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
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
import { isGoatBrowser } from '@/modules/command-bar/browser-os'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import { spaceNameProblem } from '@/modules/spaces/spaces.model'
import {
  SPACE_ICONS,
  type SpaceIcon,
  type SpacesState,
} from '@/modules/spaces/spaces.types'
import type { PinnedRowView, SidebarView } from '@/modules/spaces/spaces.view'
import { tabLabel } from '@/modules/spaces/spaces.view'
import { FolderRowMenu } from './folder-row-menu'
import { PinnedRowMenu } from './pinned-row-menu'
import {
  CloseButton,
  PageIcon,
  RenameField,
  SidebarRow,
  SidebarRowMenu,
} from './sidebar-rows'
import { SpaceColorItems } from './space-color-items'
import { SPACE_ICON_COMPONENTS, SPACE_ICON_LABELS } from './space-icons'
import { TabRowMenu } from './tab-row-menu'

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
  tabTitles,
  anyMuted,
}: {
  state: SpacesState
  view: SidebarView
  actions: SpacesActions
  onDeleteSpace: () => void
  /** Names given to tabs in the sidebar, by tab id (session storage). */
  tabTitles: Readonly<Record<string, string>>
  /** Whether any tab in the window is muted, to offer unmuting them all. */
  anyMuted: boolean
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
        onActivate={() =>
          void actions.openPinned(pinned.url, tab?.id, pinned.id)
        }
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
            <PinnedRowMenu
              row={row}
              space={space}
              folders={folders}
              actions={actions}
              onRename={() => setRenaming(pinned.id)}
              onMoveToNewFolder={() =>
                void actions
                  .moveToNewFolder(space.id, pinned.id)
                  .then((id) => setRenaming(id))
              }
            />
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
    const tabId = tab.id as number
    const label = tabLabel(tab, tabTitles[String(tabId)])
    const icon = (
      <PageIcon url={tab.url ?? tab.pendingUrl} favIconUrl={tab.favIconUrl} />
    )
    return (
      <SidebarRow
        key={tabId}
        icon={icon}
        label={label}
        active={!!tab.active}
        onActivate={() => void actions.activateTab(tabId)}
        editing={
          renaming === String(tabId) ? (
            <RenameField
              value={label}
              label="Tab name"
              icon={icon}
              onSave={(name) => {
                setRenaming(null)
                void actions.renameTab(tabId, name)
              }}
              onCancel={() => setRenaming(null)}
            />
          ) : undefined
        }
        actions={
          <>
            <TabRowMenu
              tab={tab}
              label={label}
              space={space}
              otherSpaces={otherSpaces}
              todayTabs={view.tabs}
              actions={actions}
              onRename={() => setRenaming(String(tabId))}
            />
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
                {isGoatBrowser() ? (
                  <SpaceColorItems space={space} actions={actions} />
                ) : null}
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
                {folders.length > 0 ? (
                  <>
                    <DropdownMenuItem
                      onClick={() => void actions.setAllFolders(space.id, true)}
                    >
                      <FolderOpen aria-hidden />
                      Expand all folders
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        void actions.setAllFolders(space.id, false)
                      }
                    >
                      <FolderClosed aria-hidden />
                      Collapse all folders
                    </DropdownMenuItem>
                  </>
                ) : null}
                <DropdownMenuItem
                  onClick={() => void actions.setAllMuted(true)}
                >
                  <VolumeX aria-hidden />
                  Mute all tabs
                </DropdownMenuItem>
                {anyMuted ? (
                  <DropdownMenuItem
                    onClick={() => void actions.setAllMuted(false)}
                  >
                    <Volume2 aria-hidden />
                    Unmute all tabs
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    void actions.copySpaceAsMarkdown(space, view.tabs)
                  }
                >
                  <FileText aria-hidden />
                  Copy space as Markdown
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
                  <FolderRowMenu
                    folder={folder}
                    spaceId={space.id}
                    empty={rows.length === 0}
                    actions={actions}
                    onRename={() => setRenaming(folder.id)}
                  />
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
