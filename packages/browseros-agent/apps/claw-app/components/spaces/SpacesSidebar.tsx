/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ChevronDown, ChevronRight, Layers } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/motion/button/base'
import { spacesActions } from '@/modules/spaces/spaces.actions'
import {
  PINNED_TABS_KEY,
  TAB_TITLES_KEY,
} from '@/modules/spaces/spaces.storage'
import type { Space } from '@/modules/spaces/spaces.types'
import { sidebarView, tabLabel } from '@/modules/spaces/spaces.view'
import { ArchiveList } from './ArchiveList'
import { MenuSlotProvider, useContextMenuArea } from './context-menu-area'
import { FavoritesGrid } from './FavoritesGrid'
import { MediaControls } from './MediaControls'
import { SpaceBar } from './SpaceBar'
import { SpaceSection } from './SpaceSection'
import { PageIcon, SidebarRow } from './sidebar-rows'
import {
  useCurrentWindowId,
  useSessionRecord,
  useSpacesStore,
  useWindowSpaces,
  useWindowTabs,
} from './use-spaces'

/**
 * GoatBrowser's Arc-like sidebar, shown in the browser's side panel: the
 * favourites, the space on screen with its pinned and open tabs, and the
 * switcher at the foot. Everything is read live from Chrome and storage; the
 * controls act through spacesActions.
 */
export function SpacesSidebar() {
  const windowId = useCurrentWindowId()
  const { state, archive } = useSpacesStore()
  const picks = useWindowSpaces()
  const pinLinks = useSessionRecord(PINNED_TABS_KEY)
  const tabTitles = useSessionRecord(TAB_TITLES_KEY)
  const { tabs, groups } = useWindowTabs(windowId)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Space | null>(null)
  const actions = useMemo(
    () => (windowId === null ? null : spacesActions(windowId)),
    [windowId],
  )

  // The first time the sidebar opens, Spaces switches on and the window's
  // tabs join the space it shows.
  useEffect(() => {
    if (actions && state && !state.enabled) void actions.enable()
  }, [actions, state])

  const shownId =
    windowId !== null && state
      ? (picks[String(windowId)] ?? state.lastSpaceId)
      : ''

  // Ctrl+1 to Ctrl+9 switch spaces while the sidebar has focus.
  useEffect(() => {
    if (!actions || !state) return
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return
      const n = Number(event.key)
      const target = Number.isInteger(n) && n >= 1 ? state.spaces[n - 1] : null
      if (!target) return
      event.preventDefault()
      void actions.switchTo(target.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [actions, state])

  // A right-click on the list outside a row opens the space menu, which
  // registers here from inside SpaceSection.
  const spaceMenuArea = useContextMenuArea()

  if (!state || !actions || windowId === null) {
    return <div className="h-svh bg-sidebar" aria-busy />
  }

  const view = sidebarView(state, tabs, groups, shownId, pinLinks)
  const activeTab = tabs.find((tab) => tab.active)

  return (
    <div
      id="spaces-sidebar"
      className="flex h-svh flex-col bg-sidebar text-sidebar-foreground"
    >
      <MenuSlotProvider value={spaceMenuArea.slot}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: right-click is a pointer shortcut to the space menu; its "…" button is the keyboard path. */}
        <div
          onContextMenu={spaceMenuArea.onContextMenu}
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2 pt-2 pb-2 [scrollbar-width:thin]"
        >
          <FavoritesGrid
            favorites={state.favorites}
            activeUrl={activeTab?.url}
            onOpen={(favorite) => void actions.openFavorite(favorite, tabs)}
            onRemove={(favorite) => void actions.removeFavorite(favorite.id)}
          />

          {view.chromePinned.length > 0 ? (
            <ul aria-label="Pinned in the browser" className="flex flex-col">
              {view.chromePinned.map((tab) => (
                <SidebarRow
                  key={tab.id}
                  icon={<PageIcon url={tab.url} favIconUrl={tab.favIconUrl} />}
                  label={tabLabel(tab)}
                  active={!!tab.active}
                  onActivate={() => void actions.activateTab(tab.id as number)}
                />
              ))}
            </ul>
          ) : null}

          {confirmDelete ? (
            <div
              role="alertdialog"
              aria-labelledby="delete-space-title"
              aria-describedby="delete-space-hint"
              className="flex flex-col gap-2 rounded-lg bg-card p-3"
            >
              <p
                id="delete-space-title"
                className="font-semibold text-[13px] text-foreground leading-5"
              >
                Delete {confirmDelete.name}?
              </p>
              <p
                id="delete-space-hint"
                className="text-[13px] text-muted-foreground leading-5"
              >
                Its tabs stay open and leave the space. Its pinned tabs are
                removed.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="bg-destructive/10 text-red-ink hover:bg-destructive/20"
                  onClick={() => {
                    const space = confirmDelete
                    setConfirmDelete(null)
                    void actions.deleteSpace(space)
                  }}
                >
                  Delete space
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  autoFocus
                  onClick={() => setConfirmDelete(null)}
                >
                  Keep it
                </Button>
              </div>
            </div>
          ) : null}

          {archiveOpen ? (
            <ArchiveList
              archive={archive}
              autoArchive={state.autoArchive}
              onAutoArchiveChange={(after) =>
                void actions.setAutoArchive(after)
              }
              onRestore={(entry) => void actions.restore(entry)}
              onClear={() => void actions.clearArchive()}
            />
          ) : (
            <SpaceSection
              state={state}
              view={view}
              actions={actions}
              onDeleteSpace={() => setConfirmDelete(view.space)}
              tabTitles={tabTitles}
              anyMuted={tabs.some((tab) => tab.mutedInfo?.muted)}
            />
          )}

          {!archiveOpen && view.otherGroups.length > 0 ? (
            <OtherGroups
              groups={view.otherGroups}
              onActivate={(tabId) => void actions.activateTab(tabId)}
            />
          ) : null}
        </div>
      </MenuSlotProvider>

      <MediaControls tabs={tabs} />

      <SpaceBar
        spaces={state.spaces}
        shownId={view.space.id}
        archiveOpen={archiveOpen}
        onToggleArchive={() => setArchiveOpen((open) => !open)}
        onSwitch={(space) => {
          setArchiveOpen(false)
          void actions.switchTo(space.id)
        }}
        onCreate={() => {
          setArchiveOpen(false)
          void actions.createSpace()
        }}
      />
    </div>
  )
}

/**
 * Tab groups that are not spaces, such as the ones an AI agent opens for a
 * task. They are listed so their tabs can be reached, and left as they are.
 */
function OtherGroups({
  groups,
  onActivate,
}: {
  groups: ReturnType<typeof sidebarView>['otherGroups']
  onActivate: (tabId: number) => void
}) {
  const [open, setOpen] = useState<Record<number, boolean>>({})
  return (
    <section aria-labelledby="other-groups" className="flex flex-col">
      <h2
        id="other-groups"
        className="flex h-8 items-center gap-2 px-2.5 font-semibold text-[12px] text-muted-foreground leading-4"
      >
        <Layers aria-hidden className="size-3" />
        Other tab groups
      </h2>
      <ul className="flex flex-col">
        {groups.flatMap(({ group, tabs }) => {
          const expanded = !!open[group.id]
          const Chevron = expanded ? ChevronDown : ChevronRight
          return [
            <SidebarRow
              key={`group-${group.id}`}
              icon={<Chevron className="size-4 text-muted-foreground" />}
              label={`${group.title || 'Untitled group'} · ${tabs.length}`}
              muted
              aria-expanded={expanded}
              onActivate={() =>
                setOpen((current) => ({ ...current, [group.id]: !expanded }))
              }
            />,
            ...(expanded
              ? tabs.map((tab) => (
                  <SidebarRow
                    key={tab.id}
                    className="ml-4"
                    icon={
                      <PageIcon url={tab.url} favIconUrl={tab.favIconUrl} />
                    }
                    label={tabLabel(tab)}
                    active={!!tab.active}
                    onActivate={() => onActivate(tab.id as number)}
                  />
                ))
              : []),
          ]
        })}
      </ul>
    </section>
  )
}
