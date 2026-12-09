import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import {
  ADOPT_DELAY_MS,
  GOATBROWSER_EXTENSION_ID,
  registerSpaces,
} from './spaces.background'
import { addSpace, createDefaultState } from './spaces.model'
import {
  ARCHIVE_KEY,
  loadArchive,
  loadSpaces,
  SPACES_KEY,
  setWindowSpaceId,
  windowSpaceId,
} from './spaces.storage'
import {
  adoptLooseTabs,
  moveTabToSpace,
  openInSpace,
  releaseSpaceTabs,
  renameSpaceGroups,
  spaceOfTab,
  switchSpace,
} from './spaces.tabs'
import type { SpacesState } from './spaces.types'

// A small in-memory Chrome: tabs with groups, groups with titles, and the two
// storage areas, enough to drive Spaces the way the browser would.
type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup
type Listener = (...args: unknown[]) => void

interface FakeChrome {
  tabs: Tab[]
  groups: Group[]
  local: Record<string, unknown>
  session: Record<string, unknown>
  listeners: Record<string, Listener[]>
  emit: (event: string, ...args: unknown[]) => void
}

let fake: FakeChrome
const originalChrome = (globalThis as { chrome?: unknown }).chrome

function makeTab(id: number, over: Partial<Tab> = {}): Tab {
  return {
    id,
    index: id,
    windowId: 1,
    groupId: -1,
    pinned: false,
    active: false,
    highlighted: false,
    incognito: false,
    selected: false,
    discarded: false,
    autoDiscardable: true,
    frozen: false,
    url: `https://site${id}.test/`,
    title: `Site ${id}`,
    ...over,
  } as Tab
}

function installFakeChrome() {
  let nextTab = 100
  let nextGroup = 500
  const listeners: Record<string, Listener[]> = {}
  const event = (name: string) => ({
    addListener: (fn: Listener) => {
      listeners[name] = [...(listeners[name] ?? []), fn]
    },
  })
  const area = (store: Record<string, unknown>) => ({
    get: async (key: string) => ({ [key]: structuredClone(store[key]) }),
    set: async (items: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(items)) {
        store[key] = structuredClone(value)
      }
    },
  })
  const state: FakeChrome = {
    tabs: [],
    groups: [],
    local: {},
    session: {},
    listeners,
    emit: (name, ...args) => {
      for (const fn of listeners[name] ?? []) fn(...args)
    },
  }
  const matches = (tab: Tab, query: Record<string, unknown>) =>
    Object.entries(query).every(
      ([key, value]) =>
        (tab as unknown as Record<string, unknown>)[key] === value,
    )
  const group = ({
    tabIds,
    groupId,
    createProperties,
  }: {
    tabIds: number | number[]
    groupId?: number
    createProperties?: { windowId?: number }
  }) => {
    const list = Array.isArray(tabIds) ? tabIds : [tabIds]
    let id = groupId
    if (id === undefined) {
      id = nextGroup++
      state.groups.push({
        id,
        windowId: createProperties?.windowId ?? 1,
        title: '',
        color: 'grey',
        collapsed: false,
      } as Group)
    }
    for (const tab of state.tabs) {
      if (list.includes(tab.id ?? -2)) tab.groupId = id
    }
    return Promise.resolve(id)
  }
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: area(state.local),
      session: area(state.session),
      onChanged: event('storage.onChanged'),
    },
    windows: {
      getAll: async () => [],
      // Window 7 is a popup (a Peek or quick-link window); the rest are normal.
      get: async (id: number) => ({ id, type: id === 7 ? 'popup' : 'normal' }),
      onCreated: event('windows.onCreated'),
    },
    sidePanel: { setPanelBehavior: () => Promise.resolve() },
    alarms: {
      create: () => Promise.resolve(),
      onAlarm: event('alarms.onAlarm'),
    },
    tabs: {
      query: async (query: Record<string, unknown>) =>
        state.tabs.filter((tab) => matches(tab, query)),
      get: async (id: number) => {
        const tab = state.tabs.find((candidate) => candidate.id === id)
        if (!tab) throw new Error('No tab')
        return tab
      },
      create: async ({
        windowId = 1,
        url,
        active,
      }: {
        windowId?: number
        url?: string
        active?: boolean
      }) => {
        const tab = makeTab(nextTab++, {
          windowId,
          url: url ?? 'chrome://newtab/',
        })
        if (active) for (const other of state.tabs) other.active = false
        tab.active = !!active
        state.tabs.push(tab)
        return tab
      },
      update: async (id: number, change: { active?: boolean }) => {
        if (change.active) {
          for (const tab of state.tabs) tab.active = tab.id === id
        }
      },
      group,
      ungroup: async (tabIds: number | number[]) => {
        const list = Array.isArray(tabIds) ? tabIds : [tabIds]
        for (const tab of state.tabs) {
          if (list.includes(tab.id ?? -2)) tab.groupId = -1
        }
      },
      onUpdated: event('tabs.onUpdated'),
      onCreated: event('tabs.onCreated'),
      onActivated: event('tabs.onActivated'),
      onRemoved: event('tabs.onRemoved'),
    },
    tabGroups: {
      query: async (query: { windowId?: number }) =>
        state.groups.filter(
          (g) => query.windowId === undefined || g.windowId === query.windowId,
        ),
      update: async (id: number, change: Partial<Group>) => {
        const target = state.groups.find((g) => g.id === id)
        if (target) Object.assign(target, change)
        return target
      },
    },
  }
  fake = state
}

async function saveState(state: SpacesState) {
  fake.local[SPACES_KEY] = structuredClone(state)
}

function twoSpaces(): SpacesState {
  const base = { ...createDefaultState(), enabled: true }
  return addSpace(base, { name: 'Work', icon: 'briefcase' }).state
}

const groupTitle = (tab: Tab) =>
  fake.groups.find((g) => g.id === tab.groupId)?.title ?? null

beforeEach(installFakeChrome)
afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('filing tabs into spaces', () => {
  it('makes one titled group per space and reuses it', async () => {
    const state = twoSpaces()
    fake.tabs.push(makeTab(1), makeTab(2, { pinned: true }))
    await adoptLooseTabs(1, state.spaces[0])
    expect(groupTitle(fake.tabs[0])).toBe('Personal')
    expect(fake.tabs[1].groupId).toBe(-1)
    const opened = await openInSpace(1, state.spaces[0], 'https://x.test')
    const tab = fake.tabs.find((candidate) => candidate.id === opened)
    expect(tab?.groupId).toBe(fake.tabs[0].groupId)
    expect(fake.groups).toHaveLength(1)
    expect(fake.groups[0].color).toBe('green')
  })

  it('reads a tab’s space from its group title only', () => {
    const state = twoSpaces()
    const groups = [
      { id: 7, title: 'Work' },
      { id: 8, title: 'claude/fix-login' },
    ] as Group[]
    expect(spaceOfTab({ groupId: 7 }, groups, state.spaces)?.name).toBe('Work')
    expect(spaceOfTab({ groupId: 8 }, groups, state.spaces)).toBeUndefined()
    expect(spaceOfTab({ groupId: -1 }, groups, state.spaces)).toBeUndefined()
  })
})

describe('switching spaces', () => {
  it('files loose tabs into the space left, opens a tab in an empty space, and collapses the rest', async () => {
    const state = twoSpaces()
    await saveState(state)
    const [personal, work] = state.spaces
    fake.tabs.push(makeTab(1, { active: true }), makeTab(2))
    await switchSpace(1, state, work.id)

    expect(fake.tabs.slice(0, 2).map(groupTitle)).toEqual([
      'Personal',
      'Personal',
    ])
    const active = fake.tabs.find((tab) => tab.active)
    expect(active && groupTitle(active)).toBe('Work')
    expect(fake.groups.find((g) => g.title === 'Personal')?.collapsed).toBe(
      true,
    )
    expect(await windowSpaceId(1, state)).toBe(work.id)
    expect((await loadSpaces()).lastSpaceId).toBe(work.id)

    // Back again: the space's own tab returns and Work folds away.
    await switchSpace(1, await loadSpaces(), personal.id)
    const back = fake.tabs.find((tab) => tab.active)
    expect(back && groupTitle(back)).toBe('Personal')
    expect(fake.groups.find((g) => g.title === 'Work')?.collapsed).toBe(true)
    expect(fake.groups.find((g) => g.title === 'Personal')?.collapsed).toBe(
      false,
    )
  })

  it('keeps every other window on the space it showed', async () => {
    const state = twoSpaces()
    await saveState(state)
    const [personal, work] = state.spaces
    // After a restart no window has a recorded space; each shows the last
    // space used. Switching window 1 must not move window 2 with it.
    ;(
      globalThis as unknown as { chrome: typeof chrome }
    ).chrome.windows.getAll = (async () => [
      { id: 1, type: 'normal' },
      { id: 2, type: 'normal' },
    ]) as unknown as typeof chrome.windows.getAll
    fake.tabs.push(makeTab(1, { active: true }))
    await switchSpace(1, state, work.id)
    const after = await loadSpaces()
    expect(await windowSpaceId(1, after)).toBe(work.id)
    expect(await windowSpaceId(2, after)).toBe(personal.id)
  })

  it('leaves an agent’s group alone', async () => {
    const state = twoSpaces()
    await saveState(state)
    fake.groups.push({
      id: 900,
      windowId: 1,
      title: 'claude/fix-login',
      collapsed: false,
    } as Group)
    fake.tabs.push(makeTab(1, { groupId: 900 }), makeTab(2, { active: true }))
    await switchSpace(1, state, state.spaces[1].id)
    expect(fake.tabs[0].groupId).toBe(900)
    expect(fake.groups.find((g) => g.id === 900)?.collapsed).toBe(false)
  })
})

describe('moving, renaming and releasing', () => {
  it('moves the tab on screen to another space and stays in the current one', async () => {
    const state = twoSpaces()
    await saveState(state)
    const [personal, work] = state.spaces
    await setWindowSpaceId(1, personal.id)
    fake.tabs.push(makeTab(1), makeTab(2, { active: true }))
    await adoptLooseTabs(1, personal)
    await moveTabToSpace(fake.tabs[1], state, work.id)
    expect(groupTitle(fake.tabs[1])).toBe('Work')
    expect(fake.tabs[0].active).toBe(true)
    expect(fake.groups.find((g) => g.title === 'Work')?.collapsed).toBe(true)
  })

  it('renames groups with their space and keeps tabs open when a space goes', async () => {
    const state = twoSpaces()
    fake.tabs.push(makeTab(1))
    await adoptLooseTabs(1, state.spaces[0])
    await renameSpaceGroups('Personal', 'Home')
    expect(groupTitle(fake.tabs[0])).toBe('Home')
    await releaseSpaceTabs({ ...state.spaces[0], name: 'Home' })
    expect(fake.tabs[0].groupId).toBe(-1)
    expect(fake.tabs).toHaveLength(1)
  })
})

describe('the background', () => {
  it('files a new tab after the wait, unless it was grouped first', async () => {
    const state = twoSpaces()
    await saveState(state)
    registerSpaces()
    const plain = makeTab(1)
    const agent = makeTab(2)
    fake.tabs.push(plain, agent)
    fake.emit('tabs.onCreated', plain)
    fake.emit('tabs.onCreated', agent)
    agent.groupId = 900
    await new Promise((resolve) => setTimeout(resolve, ADOPT_DELAY_MS + 50))
    expect(groupTitle(plain)).toBe('Personal')
    expect(agent.groupId).toBe(900)
  })

  it('leaves new tabs in popup windows out of every space', async () => {
    await saveState(twoSpaces())
    registerSpaces()
    const quick = makeTab(1, { windowId: 7 })
    fake.tabs.push(quick)
    fake.emit('tabs.onCreated', quick)
    await new Promise((resolve) => setTimeout(resolve, ADOPT_DELAY_MS + 50))
    expect(quick.groupId).toBe(-1)
  })

  for (const [app, id, switches] of [
    ['GoatBrowser', GOATBROWSER_EXTENSION_ID, true],
    ['BrowserOS neo', 'neo-extension-id', false],
  ] as const) {
    it(`${switches ? 'shows' : 'leaves'} the space of a tab that comes forward in ${app}`, async () => {
      const state = twoSpaces()
      await saveState(state)
      const [personal, work] = state.spaces
      ;(
        globalThis as unknown as { chrome: { runtime: unknown } }
      ).chrome.runtime = { id }
      fake.groups.push({
        id: 50,
        windowId: 1,
        title: 'Work',
        collapsed: true,
      } as Group)
      fake.tabs.push(makeTab(5, { groupId: 50 }))
      registerSpaces()
      fake.emit('tabs.onActivated', { tabId: 5, windowId: 1 })
      await new Promise((resolve) => setTimeout(resolve, 30))
      expect(await windowSpaceId(1, await loadSpaces())).toBe(
        switches ? work.id : personal.id,
      )
    })
  }

  it('does nothing while Spaces is off', async () => {
    await saveState(createDefaultState())
    registerSpaces()
    const tab = makeTab(1)
    fake.tabs.push(tab)
    fake.emit('tabs.onCreated', tab)
    await new Promise((resolve) => setTimeout(resolve, ADOPT_DELAY_MS + 50))
    expect(tab.groupId).toBe(-1)
  })

  it('archives a web page closed in a space, not one closed with its window', async () => {
    const state = twoSpaces()
    await saveState(state)
    fake.tabs.push(
      makeTab(1),
      makeTab(2),
      makeTab(3, { url: 'chrome://settings' }),
    )
    await adoptLooseTabs(1, state.spaces[0])
    registerSpaces()
    await new Promise((resolve) => setTimeout(resolve, 10))
    fake.emit('tabs.onRemoved', 1, { isWindowClosing: false, windowId: 1 })
    fake.emit('tabs.onRemoved', 2, { isWindowClosing: true, windowId: 1 })
    fake.emit('tabs.onRemoved', 3, { isWindowClosing: false, windowId: 1 })
    await new Promise((resolve) => setTimeout(resolve, 20))
    const archive = await loadArchive()
    expect(archive.map((entry) => [entry.title, entry.spaceName])).toEqual([
      ['Site 1', 'Personal'],
    ])
    expect(Array.isArray(fake.local[ARCHIVE_KEY])).toBe(true)
  })
})
