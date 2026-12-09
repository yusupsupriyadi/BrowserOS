import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { createDefaultState } from '@/modules/spaces/spaces.model'
import {
  loadSpaces,
  SPACES_KEY,
  windowSpaceId,
} from '@/modules/spaces/spaces.storage'
import { contextFor, expandToSpace } from './peek.background'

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

beforeEach(() => {
  created = []
  titled = []
  removed = []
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
    storage: { local: area(local), session: area({}) },
    windows: {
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
})
