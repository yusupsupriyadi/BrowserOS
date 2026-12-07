/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A pretend browser for previewing the Spaces sidebar as a plain web page
 * (`bun run dev:web`, then /sidepanel.html). It keeps one window's tabs and
 * tab groups in memory, storage in localStorage, and fires the same events
 * Chrome does, so every control can be tried without installing the
 * extension. Development builds only: main.tsx imports it behind a
 * build-time check, so production bundles never contain it.
 */

type Listener = (...args: unknown[]) => void

function createEvent() {
  const listeners = new Set<Listener>()
  return {
    addListener: (fn: Listener) => listeners.add(fn),
    removeListener: (fn: Listener) => listeners.delete(fn),
    emit: (...args: unknown[]) => {
      for (const fn of listeners) fn(...args)
    },
  }
}

interface PreviewTab {
  id: number
  index: number
  windowId: number
  groupId: number
  pinned: boolean
  active: boolean
  url: string
  title: string
  favIconUrl?: string
}

interface PreviewGroup {
  id: number
  windowId: number
  title: string
  color: string
  collapsed: boolean
}

const WINDOW_ID = 1
const SEED = [
  ['https://acme.example/pricing', 'Acme · Pricing plans'],
  ['https://rooms.example/friday', 'Meeting rooms · Friday'],
  ['https://docs.example/handbook', 'Team handbook'],
] as const

export function installPreviewChrome() {
  let nextTab = 10
  let nextGroup = 100
  const tabs: PreviewTab[] = SEED.map(([url, title], index) => ({
    id: nextTab++,
    index,
    windowId: WINDOW_ID,
    groupId: -1,
    pinned: false,
    active: index === 0,
    url,
    title,
  }))
  const groups: PreviewGroup[] = []
  const events = {
    tabs: Object.fromEntries(
      [
        'onCreated',
        'onUpdated',
        'onRemoved',
        'onMoved',
        'onActivated',
        'onAttached',
        'onDetached',
        'onReplaced',
      ].map((name) => [name, createEvent()]),
    ),
    groups: Object.fromEntries(
      ['onCreated', 'onUpdated', 'onRemoved', 'onMoved'].map((name) => [
        name,
        createEvent(),
      ]),
    ),
    storage: createEvent(),
  }

  const area = (name: 'local' | 'session') => {
    const prefix = `preview.${name}.`
    return {
      get: async (keys: string | string[]) => {
        const list = Array.isArray(keys) ? keys : [keys]
        const out: Record<string, unknown> = {}
        for (const key of list) {
          const raw = localStorage.getItem(prefix + key)
          if (raw !== null) out[key] = JSON.parse(raw)
        }
        return out
      },
      set: async (items: Record<string, unknown>) => {
        const changes: Record<string, { newValue: unknown }> = {}
        for (const [key, value] of Object.entries(items)) {
          localStorage.setItem(prefix + key, JSON.stringify(value))
          changes[key] = { newValue: structuredClone(value) }
        }
        events.storage.emit(changes, name)
      },
    }
  }

  const reindex = () => {
    for (const [index, tab] of tabs.entries()) tab.index = index
  }
  const changed = (tab: PreviewTab) =>
    events.tabs.onUpdated.emit(tab.id, {}, tab)
  const matches = (tab: PreviewTab, query: Record<string, unknown>) =>
    Object.entries(query).every(
      ([key, value]) =>
        (tab as unknown as Record<string, unknown>)[key] === value,
    )
  const activate = (id: number) => {
    for (const tab of tabs) tab.active = tab.id === id
    const tab = tabs.find((candidate) => candidate.id === id)
    // Chrome expands a collapsed group when one of its tabs becomes active.
    const group = groups.find((candidate) => candidate.id === tab?.groupId)
    if (group?.collapsed) {
      group.collapsed = false
      events.groups.onUpdated.emit(group)
    }
    events.tabs.onActivated.emit({ tabId: id, windowId: WINDOW_ID })
  }

  const chromeApi = {
    runtime: { id: undefined, getURL: (path: string) => path },
    windows: { getCurrent: async () => ({ id: WINDOW_ID }) },
    sidePanel: { setPanelBehavior: async () => {} },
    storage: {
      local: area('local'),
      session: area('session'),
      onChanged: events.storage,
    },
    tabs: {
      ...events.tabs,
      query: async (query: Record<string, unknown>) =>
        tabs.filter((tab) => matches(tab, query)).map((tab) => ({ ...tab })),
      get: async (id: number) => {
        const tab = tabs.find((candidate) => candidate.id === id)
        if (!tab) throw new Error(`No tab with id ${id}`)
        return { ...tab }
      },
      create: async ({
        url,
        active = true,
      }: {
        url?: string
        active?: boolean
      }) => {
        const target = url ?? 'chrome://newtab/'
        const tab: PreviewTab = {
          id: nextTab++,
          index: tabs.length,
          windowId: WINDOW_ID,
          groupId: -1,
          pinned: false,
          active: false,
          url: target,
          title: target.startsWith('chrome://newtab')
            ? 'New Tab'
            : new URL(target).hostname,
        }
        tabs.push(tab)
        events.tabs.onCreated.emit({ ...tab })
        if (active) activate(tab.id)
        return { ...tab }
      },
      update: async (id: number, change: { active?: boolean }) => {
        if (change.active) activate(id)
        return tabs.find((tab) => tab.id === id)
      },
      remove: async (id: number) => {
        const index = tabs.findIndex((tab) => tab.id === id)
        if (index === -1) return
        const [tab] = tabs.splice(index, 1)
        reindex()
        events.tabs.onRemoved.emit(id, {
          windowId: WINDOW_ID,
          isWindowClosing: false,
        })
        if (tab.active && tabs.length) activate(tabs[Math.max(0, index - 1)].id)
      },
      group: async ({
        tabIds,
        groupId,
      }: {
        tabIds: number | number[]
        groupId?: number
      }) => {
        const list = Array.isArray(tabIds) ? tabIds : [tabIds]
        let id = groupId
        if (id === undefined) {
          id = nextGroup++
          const group = {
            id,
            windowId: WINDOW_ID,
            title: '',
            color: 'grey',
            collapsed: false,
          }
          groups.push(group)
          events.groups.onCreated.emit(group)
        }
        for (const tab of tabs) {
          if (list.includes(tab.id)) {
            tab.groupId = id
            changed(tab)
          }
        }
        return id
      },
      ungroup: async (tabIds: number | number[]) => {
        const list = Array.isArray(tabIds) ? tabIds : [tabIds]
        for (const tab of tabs) {
          if (list.includes(tab.id)) {
            tab.groupId = -1
            changed(tab)
          }
        }
      },
    },
    tabGroups: {
      ...events.groups,
      TAB_GROUP_ID_NONE: -1,
      query: async (query: { windowId?: number }) =>
        groups
          .filter(
            (group) =>
              (query.windowId === undefined ||
                group.windowId === query.windowId) &&
              tabs.some((tab) => tab.groupId === group.id),
          )
          .map((group) => ({ ...group })),
      update: async (id: number, change: Partial<PreviewGroup>) => {
        const group = groups.find((candidate) => candidate.id === id)
        if (!group) return undefined
        const holdsActive = tabs.some((tab) => tab.groupId === id && tab.active)
        if (change.collapsed && holdsActive)
          throw new Error('Group holds the active tab')
        Object.assign(group, change)
        events.groups.onUpdated.emit({ ...group })
        return { ...group }
      },
    },
  }
  ;(globalThis as { chrome?: unknown }).chrome = chromeApi
}
