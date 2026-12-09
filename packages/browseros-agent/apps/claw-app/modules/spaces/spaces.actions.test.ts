import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { spacesActions } from './spaces.actions'
import { createDefaultState } from './spaces.model'
import { PINNED_TABS_KEY, SPACES_KEY } from './spaces.storage'
import type { PinnedTab, SpacesState } from './spaces.types'

const originalChrome = (globalThis as { chrome?: unknown }).chrome
let local: Record<string, unknown>
let session: Record<string, unknown>

const area = (store: Record<string, unknown>) => ({
  get: async (key: string) => ({ [key]: structuredClone(store[key]) }),
  set: async (items: Record<string, unknown>) => {
    Object.assign(store, structuredClone(items))
  },
})

beforeEach(() => {
  local = {}
  session = {}
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: { local: area(local), session: area(session) },
  }
})
afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('pinning a tab', () => {
  it('links the tab to its new pin, so it stays under it when it navigates', async () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    local[SPACES_KEY] = structuredClone(state)
    const spaceId = state.spaces[0].id
    const tab = {
      id: 42,
      windowId: 1,
      title: 'Org',
      url: 'https://example.org/',
    } as chrome.tabs.Tab

    await spacesActions(1).pinTab(spaceId, tab)

    const saved = local[SPACES_KEY] as SpacesState
    const pin = saved.pinned[spaceId][0] as PinnedTab
    expect(pin.url).toBe('https://example.org/')
    expect(session[PINNED_TABS_KEY]).toEqual({ '42': pin.id })
  })
})
