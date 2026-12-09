import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { loadTabTitles, setTabTitle, TAB_TITLES_KEY } from './spaces.storage'

const originalChrome = (globalThis as { chrome?: unknown }).chrome
let session: Record<string, unknown>

beforeEach(() => {
  session = {}
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      session: {
        get: async (key: string) => ({ [key]: structuredClone(session[key]) }),
        set: async (items: Record<string, unknown>) => {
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
