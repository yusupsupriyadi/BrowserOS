import { describe, expect, it } from 'bun:test'
import { idleTabsToArchive, setAutoArchive } from './spaces.auto-archive'
import { createDefaultState, parseState } from './spaces.model'
import type { SpacesState } from './spaces.types'

type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup

const HOUR = 3_600_000
const NOW = 100 * 86_400_000

function stateWithPins(): SpacesState {
  const state = createDefaultState()
  const personal = state.spaces[0]
  return {
    ...state,
    enabled: true,
    favorites: [{ id: 'f', title: 'Fav', url: 'https://fav.test/' }],
    pinned: {
      [personal.id]: [
        { kind: 'tab', id: 'p', title: 'Pinned', url: 'https://pinned.test' },
      ],
    },
  }
}

const tab = (id: number, fields: Partial<Tab>): Tab =>
  ({
    id,
    index: id,
    windowId: 1,
    groupId: 7,
    pinned: false,
    active: false,
    audible: false,
    url: `https://site${id}.test/`,
    lastAccessed: NOW - 13 * HOUR,
    ...fields,
  }) as Tab

const groups = (state: SpacesState): Group[] =>
  [
    { id: 7, windowId: 1, title: state.spaces[0].name },
    { id: 99, windowId: 1, title: 'agent task' },
  ] as Group[]

function sampleTabs(): Tab[] {
  return [
    tab(1, {}),
    tab(2, { lastAccessed: NOW - 11 * HOUR }),
    tab(3, { groupId: -1 }),
    tab(4, { active: true }),
    tab(5, { audible: true }),
    tab(6, { pinned: true, groupId: -1 }),
    tab(7, { url: 'https://pinned.test/' }),
    tab(8, { url: 'https://fav.test' }),
    tab(9, { groupId: 99 }),
    tab(10, { lastAccessed: undefined }),
  ]
}

describe('auto-archive setting', () => {
  it('defaults to 12 hours in a new state', () => {
    expect(createDefaultState().autoArchive).toBe('12h')
  })

  it('loads state saved before the setting existed with 12 hours', () => {
    const saved = createDefaultState()
    const { autoArchive: _dropped, ...old } = saved
    const parsed = parseState({ ...old, enabled: true })
    expect(parsed.autoArchive).toBe('12h')
    expect(parsed.spaces).toEqual(saved.spaces)
    expect(parsed.enabled).toBe(true)
  })

  it('replaces an unknown value with 12 hours', () => {
    const parsed = parseState({ ...createDefaultState(), autoArchive: 'soon' })
    expect(parsed.autoArchive).toBe('12h')
  })

  it('keeps a valid saved value', () => {
    const parsed = parseState({ ...createDefaultState(), autoArchive: '7d' })
    expect(parsed.autoArchive).toBe('7d')
  })

  it('can be set to never', () => {
    expect(setAutoArchive(createDefaultState(), 'never').autoArchive).toBe(
      'never',
    )
  })
})

describe('idleTabsToArchive', () => {
  it('picks only idle tabs of spaces that nothing protects', () => {
    const state = stateWithPins()
    expect(idleTabsToArchive(state, sampleTabs(), groups(state), NOW)).toEqual([
      1, 3,
    ])
  })

  it('waits longer with a 24 hour threshold', () => {
    const state = setAutoArchive(stateWithPins(), '24h')
    expect(idleTabsToArchive(state, sampleTabs(), groups(state), NOW)).toEqual(
      [],
    )
  })

  it('archives nothing when set to never', () => {
    const state = setAutoArchive(stateWithPins(), 'never')
    const old = sampleTabs().map((entry) => ({ ...entry, lastAccessed: 0 }))
    expect(idleTabsToArchive(state, old, groups(state), NOW)).toEqual([])
  })

  it('keeps the tab of a pin even after it left the pinned page', () => {
    const state = stateWithPins()
    const wandered = [tab(11, { url: 'https://elsewhere.test/' })]
    expect(
      idleTabsToArchive(state, wandered, groups(state), NOW, { '11': 'p' }),
    ).toEqual([])
    expect(
      idleTabsToArchive(state, wandered, groups(state), NOW, {
        '11': 'deleted-pin',
      }),
    ).toEqual([11])
  })

  it('leaves pages it could not reopen from the archive', () => {
    const state = stateWithPins()
    const local = [
      tab(12, { url: 'file:///C:/notes.txt' }),
      tab(13, { url: 'chrome://settings/' }),
      tab(14, { url: 'chrome-extension://abc/page.html' }),
    ]
    expect(idleTabsToArchive(state, local, groups(state), NOW)).toEqual([])
  })

  it('never picks the active tab, even when it is the only idle one', () => {
    const state = stateWithPins()
    const only = [tab(1, { active: true, lastAccessed: 0 })]
    expect(idleTabsToArchive(state, only, groups(state), NOW)).toEqual([])
  })
})
