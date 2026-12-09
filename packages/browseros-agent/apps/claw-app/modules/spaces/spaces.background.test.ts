import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import {
  AUTO_ARCHIVE_ALARM,
  ensureAutoArchiveAlarm,
  runAutoArchive,
} from './spaces.background'
import { createDefaultState } from './spaces.model'
import { SPACES_KEY } from './spaces.storage'
import type { SpacesState } from './spaces.types'

type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup

const HOUR = 3_600_000
const NOW = 50 * 86_400_000
const originalChrome = (globalThis as { chrome?: unknown }).chrome

let stored: Record<string, unknown>
let removed: number[][]

const tab = (id: number, windowId: number, over: Partial<Tab> = {}): Tab =>
  ({
    id,
    index: id,
    windowId,
    groupId: -1,
    pinned: false,
    active: false,
    audible: false,
    url: `https://site${id}.test/`,
    lastAccessed: NOW - 20 * HOUR,
    ...over,
  }) as Tab

function install(tabs: Tab[], groups: Group[]) {
  stored = {}
  removed = []
  ;(globalThis as { chrome?: unknown }).chrome = {
    storage: {
      local: {
        get: async (key: string) => ({ [key]: structuredClone(stored[key]) }),
        set: async (items: Record<string, unknown>) => {
          Object.assign(stored, structuredClone(items))
        },
      },
      session: { get: async (key: string) => ({ [key]: undefined }) },
    },
    tabs: {
      query: async () => tabs,
      remove: async (ids: number[]) => {
        removed.push(ids)
      },
    },
    tabGroups: { query: async () => groups },
  }
}

function save(state: SpacesState) {
  stored[SPACES_KEY] = structuredClone(state)
}

describe('runAutoArchive', () => {
  beforeEach(() => {
    install(
      [
        tab(1, 1, { groupId: 7 }),
        tab(2, 1, { active: true, groupId: 7 }),
        tab(3, 2),
        tab(4, 2, { active: true }),
        tab(5, 2, { lastAccessed: NOW - HOUR }),
      ],
      [{ id: 7, windowId: 1, title: 'Personal' } as Group],
    )
  })
  afterEach(() => {
    ;(globalThis as { chrome?: unknown }).chrome = originalChrome
  })

  it('closes idle space tabs of every window in one call', async () => {
    save({ ...createDefaultState(), enabled: true })
    expect(await runAutoArchive(NOW)).toBe(2)
    expect(removed).toEqual([[1, 3]])
  })

  it('does nothing before Spaces is switched on', async () => {
    save(createDefaultState())
    expect(await runAutoArchive(NOW)).toBe(0)
    expect(removed).toEqual([])
  })

  it('does nothing when set to never', async () => {
    save({ ...createDefaultState(), enabled: true, autoArchive: 'never' })
    expect(await runAutoArchive(NOW)).toBe(0)
    expect(removed).toEqual([])
  })
})

describe('ensureAutoArchiveAlarm', () => {
  afterEach(() => {
    ;(globalThis as { chrome?: unknown }).chrome = originalChrome
  })

  it('creates the alarm once and leaves a running one alone', async () => {
    const alarms = new Map<string, chrome.alarms.Alarm>()
    let created = 0
    ;(globalThis as { chrome?: unknown }).chrome = {
      alarms: {
        get: async (name: string) => alarms.get(name),
        create: async (name: string, info: { periodInMinutes: number }) => {
          created += 1
          alarms.set(name, {
            name,
            periodInMinutes: info.periodInMinutes,
            scheduledTime: 0,
            persistAcrossSessions: true,
          })
        },
      },
    }
    await ensureAutoArchiveAlarm()
    await ensureAutoArchiveAlarm()
    expect(created).toBe(1)
    expect(alarms.get(AUTO_ARCHIVE_ALARM)?.periodInMinutes).toBe(15)
  })
})
