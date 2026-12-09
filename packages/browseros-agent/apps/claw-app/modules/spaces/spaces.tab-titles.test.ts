import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import {
  linkPinnedTab,
  loadPinnedTabs,
  loadTabTitles,
  PINNED_TABS_KEY,
  setTabTitle,
  TAB_TITLES_KEY,
  unlinkTab,
} from './spaces.storage'

const originalChrome = (globalThis as { chrome?: unknown }).chrome
let session: Record<string, unknown>
let writes: number

beforeEach(() => {
  session = {}
  writes = 0
  // Reads and writes each take a turn of the event loop, as the real storage
  // does, so overlapping read-modify-write calls can interleave.
  const tick = () => new Promise((resolve) => setTimeout(resolve, 1))
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      session: {
        get: async (key: string) => {
          await tick()
          return { [key]: structuredClone(session[key]) }
        },
        set: async (items: Record<string, unknown>) => {
          await tick()
          writes += 1
          Object.assign(session, structuredClone(items))
        },
      },
    },
  }
})
afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('tab renames', () => {
  it('keeps a trimmed name, cut to 80 characters', async () => {
    await setTabTitle(4, `  ${'x'.repeat(90)}  `)
    expect((await loadTabTitles())['4']).toBe('x'.repeat(80))
  })

  it('clears the rename when the name is empty', async () => {
    await setTabTitle(4, 'Mine')
    await setTabTitle(4, '   ')
    expect(await loadTabTitles()).toEqual({})
    expect(session[TAB_TITLES_KEY]).toEqual({})
  })
})

describe('session maps under overlapping writes', () => {
  it('keeps every link when tabs are linked at the same time', async () => {
    await Promise.all([
      linkPinnedTab(1, 'a'),
      linkPinnedTab(2, 'b'),
      linkPinnedTab(3, 'c'),
    ])
    expect(await loadPinnedTabs()).toEqual({ '1': 'a', '2': 'b', '3': 'c' })
  })

  it('keeps a rename made while other tabs close', async () => {
    await setTabTitle(1, 'Mine')
    await Promise.all([
      unlinkTab(7),
      setTabTitle(7, ''),
      setTabTitle(2, 'Other'),
      setTabTitle(8, ''),
    ])
    expect(await loadTabTitles()).toEqual({ '1': 'Mine', '2': 'Other' })
    expect(session[PINNED_TABS_KEY]).toBeUndefined()
  })

  it('writes nothing when clearing a tab that had no name', async () => {
    await setTabTitle(9, '')
    expect(writes).toBe(0)
  })
})
