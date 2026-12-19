import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { createDefaultState } from '@/modules/spaces/spaces.model'
import {
  loadSpaces,
  SPACES_KEY,
  windowSpaceId,
} from '@/modules/spaces/spaces.storage'
import { contextFor, expandToSpace, PEEK_WINDOWS_KEY } from './peek.background'

const originalChrome = (globalThis as { chrome?: unknown }).chrome
const state = {
  ...createDefaultState(),
  enabled: true,
}
state.spaces = [
  { id: 'home', name: 'Personal', icon: 'user' },
  { id: 'work', name: 'Work', icon: 'user' },
]
state.lastSpaceId = 'home'
state.pinned = { home: [], work: [] }

let created: { windowId?: number; url?: string }[]
let titled: string[]
let removed: number[]
let session: Record<string, unknown>

/** The installed mock, for tests that change one of its methods. */
const mockWindows = () =>
  (globalThis as unknown as { chrome: { windows: Record<string, unknown> } })
    .chrome.windows

beforeEach(() => {
  created = []
  titled = []
  removed = []
  session = {}
  const local: Record<string, unknown> = {
    [SPACES_KEY]: structuredClone(state),
  }
  const area = (store: Record<string, unknown>) => ({
    get: async (key: string) => ({ [key]: structuredClone(store[key]) }),
    set: async (items: Record<string, unknown>) => {
      Object.assign(store, items)
    },
  })
  ;(globalThis as { chrome?: unknown }).chrome = {
    runtime: {},
    storage: { local: area(local), session: area(session) },
    windows: {
      get: async (id: number) => {
        if (id === 3 || id === 9) return { id, type: 'normal' }
        throw new Error('Window not found')
      },
      getLastFocused: async () => ({ id: 3, type: 'normal' }),
      getAll: async () => [{ id: 3, type: 'normal' }],
      update: async () => ({}),
      remove: async (id: number) => {
        removed.push(id)
      },
    },
    tabs: {
      create: async (options: { windowId?: number; url?: string }) => {
        created.push(options)
        return { id: 40 }
      },
      group: async () => 600,
      query: async ({ groupId }: { groupId?: number }) =>
        groupId === 600 ? [{ id: 40, groupId: 600 }] : [],
      update: async () => ({}),
    },
    tabGroups: {
      // The group the page went into exists once it has its title.
      query: async () =>
        titled.map((title) => ({ id: 600, title, collapsed: false })),
      update: async (_id: number, { title }: { title?: string }) => {
        if (title) titled.push(title)
        return {}
      },
    },
    browserOS: {
      getQuickLinkWindows: (done: (ids: number[]) => void) => done([9]),
    },
  }
})
afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('quick-link windows', () => {
  it('list every space so the page can be moved into one', async () => {
    const reply = await contextFor({ id: 1, windowId: 9 } as chrome.tabs.Tab)
    expect(reply.bar).toBe('quick')
    expect(reply.spaces).toEqual([
      { id: 'home', name: 'Personal' },
      { id: 'work', name: 'Work' },
    ])
  })

  it('move the page into the chosen space of a normal window', async () => {
    await expandToSpace(
      { id: 1, windowId: 9, url: 'https://a.test/' } as chrome.tabs.Tab,
      'work',
    )
    expect(created).toEqual([
      { windowId: 3, url: 'https://a.test/', active: true },
    ] as never)
    expect(titled).toEqual(['Work'])
    expect(removed).toEqual([9])
    // The window now shows Work, the space the page went into.
    expect(await windowSpaceId(3, await loadSpaces())).toBe('work')
  })

  it('opens a Peek in the last focused window when its own window closed', async () => {
    // Peek window 9 came from window 5, which is gone; 3 was focused last.
    session[PEEK_WINDOWS_KEY] = { '9': 5 }
    await expandToSpace({
      id: 1,
      windowId: 9,
      url: 'https://a.test/',
    } as chrome.tabs.Tab)
    expect(created).toEqual([
      { windowId: 3, url: 'https://a.test/', active: true },
    ] as never)
    expect(removed).toEqual([9])
  })

  it('opens a new window on the page, once, when no normal window is left', async () => {
    const windows: unknown[] = []
    Object.assign(mockWindows(), {
      getLastFocused: async () => {
        throw new Error('No window')
      },
      create: async (options: unknown) => {
        windows.push(options)
        return { id: 10, tabs: [{ id: 77 }] }
      },
    })
    await expandToSpace({
      id: 1,
      windowId: 9,
      url: 'https://a.test/',
    } as chrome.tabs.Tab)
    expect(windows).toEqual([{ url: 'https://a.test/', type: 'normal' }])
    // The window's own tab carries the page; no second copy is opened.
    expect(created).toEqual([])
    expect(titled).toEqual(['Personal'])
    expect(await windowSpaceId(10, await loadSpaces())).toBe('home')
    expect(removed).toEqual([9])
  })
})
