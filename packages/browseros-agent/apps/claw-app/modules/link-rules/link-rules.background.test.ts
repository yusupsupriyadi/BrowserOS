import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { LINK_RULES_PREF } from '@/modules/goatbrowser/goatbrowser-prefs'
import { addSpace, createDefaultState } from '@/modules/spaces/spaces.model'
import { SPACES_KEY } from '@/modules/spaces/spaces.storage'
import { syncLinkRules } from './link-rules.background'
import { LINK_RULES_KEY } from './link-rules.model'

const originalChrome = (globalThis as { chrome?: unknown }).chrome

let prefValues: Record<string, unknown> = {}
let syncCalls = 0

beforeEach(() => {
  syncCalls = 0
  prefValues = {}
  let state = createDefaultState()
  const result = addSpace(state, { name: 'Work' })
  state = result.state
  const workSpaceId = result.space?.id ?? 'work'

  const local: Record<string, unknown> = {
    [LINK_RULES_KEY]: [
      { id: 'a', host: 'github.com', spaceId: workSpaceId },
      { id: 'b', host: 'x.com', spaceId: 'gone' },
    ],
    [SPACES_KEY]: state,
  }

  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: {
        get: async (key: string) => {
          const val = local[key]
          return { [key]: val }
        },
      },
    },
    browserOS: {
      setPref: (
        name: string,
        value: unknown,
        _timeout: unknown,
        done: (result: void) => void,
      ) => {
        prefValues[name] = value
        syncCalls++
        done()
      },
    },
  }
})

afterEach(() => {
  ;(globalThis as { chrome?: unknown }).chrome = originalChrome
})

describe('syncLinkRules', () => {
  it('syncs rules to the browser pref, dropping rules for deleted spaces', async () => {
    await syncLinkRules()
    expect(syncCalls).toBe(1)
    const pref = prefValues[LINK_RULES_PREF]
    expect(typeof pref).toBe('string')
    const parsed = JSON.parse(pref as string)
    // Only the rule for existing space (work) should be synced
    expect(parsed).toEqual([{ host: 'github.com', space: 'Work' }])
  })

  it('handles empty rules', async () => {
    const chrome = (
      globalThis as unknown as {
        chrome: { storage: { local: Record<string, unknown> } }
      }
    ).chrome
    chrome.storage.local.get = async () => ({ [LINK_RULES_KEY]: [] })
    await syncLinkRules()
    const pref = prefValues[LINK_RULES_PREF]
    expect(pref).toBe('[]')
  })
})
