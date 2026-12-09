/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Live views for the Spaces sidebar. Chrome is the source of truth for tabs
 * and groups and extension storage for everything else; both push changes as
 * events, so the sidebar re-reads on every event rather than keeping its own
 * copy that could drift from the browser.
 */

import { useEffect, useState } from 'react'
import { parseArchive, parseState } from '@/modules/spaces/spaces.model'
import {
  ARCHIVE_KEY,
  SPACES_KEY,
  WINDOW_SPACE_KEY,
} from '@/modules/spaces/spaces.storage'
import type { ArchivedTab, SpacesState } from '@/modules/spaces/spaces.types'

/** The stored Spaces state and archive, kept current with storage. */
export function useSpacesStore(): {
  state: SpacesState | null
  archive: ArchivedTab[]
} {
  const [state, setState] = useState<SpacesState | null>(null)
  const [archive, setArchive] = useState<ArchivedTab[]>([])

  useEffect(() => {
    let alive = true
    void chrome.storage.local.get([SPACES_KEY, ARCHIVE_KEY]).then((stored) => {
      if (!alive) return
      setState(parseState(stored[SPACES_KEY]))
      setArchive(parseArchive(stored[ARCHIVE_KEY]))
    })
    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area !== 'local') return
      if (changes[SPACES_KEY])
        setState(parseState(changes[SPACES_KEY].newValue))
      if (changes[ARCHIVE_KEY]) {
        setArchive(parseArchive(changes[ARCHIVE_KEY].newValue))
      }
    }
    chrome.storage.onChanged.addListener(onChanged)
    return () => {
      alive = false
      chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])

  return { state, archive }
}

/**
 * A string map kept in session storage (which space each window shows, which
 * tab a pin opened), kept current as the background or another sidebar
 * writes it.
 */
export function useSessionRecord(key: string): Record<string, string> {
  const [record, setRecord] = useState<Record<string, string>>({})
  useEffect(() => {
    let alive = true
    const read = (value: unknown) =>
      typeof value === 'object' && value !== null
        ? (value as Record<string, string>)
        : {}
    void chrome.storage.session.get(key).then((stored) => {
      if (alive) setRecord(read(stored[key]))
    })
    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area === 'session' && changes[key]) {
        setRecord(read(changes[key].newValue))
      }
    }
    chrome.storage.onChanged.addListener(onChanged)
    return () => {
      alive = false
      chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [key])
  return record
}

/** Which space each window shows, from session storage. */
export const useWindowSpaces = () => useSessionRecord(WINDOW_SPACE_KEY)

/** The window this sidebar belongs to. */
export function useCurrentWindowId(): number | null {
  const [windowId, setWindowId] = useState<number | null>(null)
  useEffect(() => {
    void chrome.windows.getCurrent().then((win) => {
      if (typeof win.id === 'number') setWindowId(win.id)
    })
  }, [])
  return windowId
}

export interface WindowTabs {
  tabs: chrome.tabs.Tab[]
  groups: chrome.tabGroups.TabGroup[]
}

const TAB_EVENTS = [
  'onCreated',
  'onUpdated',
  'onRemoved',
  'onMoved',
  'onActivated',
  'onAttached',
  'onDetached',
  'onReplaced',
] as const
const GROUP_EVENTS = ['onCreated', 'onUpdated', 'onRemoved', 'onMoved'] as const

/** The window's tabs in strip order and its tab groups, kept current. */
export function useWindowTabs(windowId: number | null): WindowTabs {
  const [view, setView] = useState<WindowTabs>({ tabs: [], groups: [] })

  useEffect(() => {
    if (windowId === null) return
    let alive = true
    // Events arrive in bursts (a page load fires several onUpdated), so one
    // read per burst is plenty. A timer, not an animation frame: GoatBrowser
    // hosts this page in its tab strip, where frames stop while the window is
    // covered, and the list must still be current when it comes back.
    let pending: ReturnType<typeof setTimeout> | undefined
    const read = () => {
      if (pending !== undefined) return
      pending = setTimeout(() => {
        pending = undefined
        void Promise.all([
          chrome.tabs.query({ windowId }),
          chrome.tabGroups.query({ windowId }),
        ]).then(([tabs, groups]) => {
          if (alive) setView({ tabs, groups })
        })
      }, 16)
    }
    read()
    const tabEvents = TAB_EVENTS.map((name) => chrome.tabs[name])
    const groupEvents = GROUP_EVENTS.map((name) => chrome.tabGroups[name])
    for (const event of [...tabEvents, ...groupEvents]) {
      ;(event as chrome.events.Event<() => void>).addListener(read)
    }
    return () => {
      alive = false
      clearTimeout(pending)
      for (const event of [...tabEvents, ...groupEvents]) {
        ;(event as chrome.events.Event<() => void>).removeListener(read)
      }
    }
  }, [windowId])

  return view
}
