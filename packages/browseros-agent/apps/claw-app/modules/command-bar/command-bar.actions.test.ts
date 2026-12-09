import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { createDefaultState } from '@/modules/spaces/spaces.model'
import { SPACES_KEY } from '@/modules/spaces/spaces.storage'
import { runItem } from './command-bar.actions'

const originalChrome = (globalThis as { chrome?: unknown }).chrome
let grouped: { tabIds: number[]; groupId?: number }[]
let activated: number[]
let searched: { text: string; windowId?: number }[]
let created: { url?: string }[]
let searchResult: number
let sidebarToggles: (number | undefined)[]

beforeEach(() => {
  grouped = []
  activated = []
  searched = []
  created = []
  searchResult = 77
  sidebarToggles = []
  const local: Record<string, unknown> = {
    [SPACES_KEY]: { ...createDefaultState(), enabled: true },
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
    tabs: {
      query: async () => [],
      update: async (id: number) => {
        activated.push(id)
      },
      create: async ({ url }: { url?: string }) => {
        created.push({ url })
        return { id: 90 }
      },
      group: async (options: { tabIds: number[]; groupId?: number }) => {
        grouped.push(options)
        return 500
      },
    },
    tabGroups: { query: async () => [], update: async () => ({}) },
    browserOS: {
      searchOrNavigate: (
        text: string,
        windowId: number | undefined,
        done: (tabId: number) => void,
      ) => {
        searched.push({ text, windowId })
        done(searchResult)
      },
      toggleSidebar: (
        windowId: number | undefined,
        done: (toggled: boolean) => void,
      ) => {
        sidebarToggles.push(windowId)
        done(true)
      },
    },
  }
})
afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('runItem', () => {
  it('searches or navigates typed text and files the new tab into the space', async () => {
    await runItem({ id: 'search', kind: 'search', title: 'cats' }, 3)
    expect(searched).toEqual([{ text: 'cats', windowId: 3 }])
    expect(grouped[0]?.tabIds).toEqual([77])
  })

  it('opens a typed address itself when the browser cannot classify it', async () => {
    searchResult = -1
    await runItem({ id: 'search', kind: 'search', title: 'example.com' }, 3)
    expect(created).toEqual([{ url: 'https://example.com' }])
  })

  it('switches to an open tab instead of opening it again', async () => {
    await runItem(
      { id: 'tab:5', kind: 'tab', title: 'A', url: 'https://a.test', tabId: 5 },
      3,
    )
    expect(activated).toEqual([5])
    expect(created).toEqual([])
  })

  it('toggles the sidebar of the window the bar was opened over', async () => {
    await runItem(
      {
        id: 'action:toggle-sidebar',
        kind: 'action',
        title: 'Toggle sidebar',
        actionId: 'toggle-sidebar',
      },
      3,
    )
    expect(sidebarToggles).toEqual([3])
  })
})
