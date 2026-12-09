import { describe, expect, it } from 'bun:test'
import {
  addFolder,
  addSpace,
  createDefaultState,
  moveToFolder,
  pinTab,
} from './spaces.model'
import { sidebarView, tabLabel } from './spaces.view'

type Tab = chrome.tabs.Tab
type Group = chrome.tabGroups.TabGroup

const tab = (id: number, over: Partial<Tab> = {}): Tab =>
  ({
    id,
    windowId: 1,
    groupId: -1,
    pinned: false,
    url: `https://site${id}.test/`,
    title: `Site ${id}`,
    ...over,
  }) as Tab

function setup() {
  let state = addSpace(createDefaultState(), { name: 'Work' }).state
  const [personal, work] = state.spaces
  state = pinTab(state, personal.id, {
    title: 'Docs',
    url: 'https://docs.test',
  })
  state = pinTab(state, personal.id, {
    title: 'Mail',
    url: 'https://mail.test',
  })
  const folder = addFolder(state, personal.id, 'Reading')
  state = folder.state
  const mail = state.pinned[personal.id].find(
    (entry) => entry.kind === 'tab' && entry.title === 'Mail',
  )
  state = moveToFolder(state, personal.id, mail?.id ?? '', folder.folder.id)
  const groups = [
    { id: 10, title: 'Personal' },
    { id: 20, title: 'Work' },
    { id: 30, title: 'claude/fix-login' },
  ] as Group[]
  return { state, personal, work, groups }
}

describe('sidebarView', () => {
  it('shows the space’s own and loose tabs, with pinned pages claiming their tab', () => {
    const { state, personal, groups } = setup()
    const tabs = [
      tab(1, { groupId: 10, url: 'https://docs.test/#top' }),
      tab(2, { groupId: 10 }),
      tab(3, { groupId: 20 }),
      tab(4),
      tab(5, { groupId: 30 }),
      tab(6, { pinned: true }),
    ]
    const view = sidebarView(state, tabs, groups, personal.id)
    expect(view.space.name).toBe('Personal')
    expect(view.tabs.map((t) => t.id)).toEqual([2, 4])
    expect(
      view.pinned.map((node) =>
        node.kind === 'folder'
          ? `${node.folder.name}:${node.rows.map((r) => r.pinned.title).join(',')}`
          : `${node.pinned.title}@${node.tab?.id ?? '-'}`,
      ),
    ).toEqual(['Reading:Mail', 'Docs@1'])
    expect(view.otherGroups.map((g) => [g.group.title, g.tabs.length])).toEqual(
      [['claude/fix-login', 1]],
    )
    expect(view.chromePinned.map((t) => t.id)).toEqual([6])
  })

  it('falls back to the first space when the shown one is gone', () => {
    const { state, groups } = setup()
    expect(sidebarView(state, [], groups, 'missing').space.name).toBe(
      'Personal',
    )
  })

  it('shows no tabs of other spaces', () => {
    const { state, work, groups } = setup()
    const view = sidebarView(
      state,
      [tab(1, { groupId: 10 }), tab(2, { groupId: 20 })],
      groups,
      work.id,
    )
    expect(view.tabs.map((t) => t.id)).toEqual([2])
    expect(view.pinned).toEqual([])
  })
})

describe('pinned tabs that wandered', () => {
  it('keeps a linked tab under its pin after it navigates away', () => {
    const { state, personal, groups } = setup()
    const docs = state.pinned[personal.id].find(
      (entry) => entry.kind === 'tab' && entry.title === 'Docs',
    )
    const tabs = [tab(5, { groupId: 10, url: 'https://elsewhere.test/' })]
    const view = sidebarView(state, tabs, groups, personal.id, {
      '5': docs?.id ?? '',
    })
    const row = view.pinned.find(
      (node) => node.kind === 'tab' && node.pinned.title === 'Docs',
    )
    expect(row?.kind === 'tab' && row.tab?.id).toBe(5)
    expect(row?.kind === 'tab' && row.wandered).toBe(true)
    expect(view.tabs.map((t) => t.id)).toEqual([])
  })

  it('treats the same tab as a plain tab without the link', () => {
    const { state, personal, groups } = setup()
    const tabs = [tab(5, { groupId: 10, url: 'https://elsewhere.test/' })]
    const view = sidebarView(state, tabs, groups, personal.id)
    expect(view.tabs.map((t) => t.id)).toEqual([5])
  })

  it('does not mark a pin whose tab is still on its page', () => {
    const { state, personal, groups } = setup()
    const tabs = [tab(1, { groupId: 10, url: 'https://docs.test/' })]
    const view = sidebarView(state, tabs, groups, personal.id)
    const row = view.pinned.find(
      (node) => node.kind === 'tab' && node.pinned.title === 'Docs',
    )
    expect(row?.kind === 'tab' && row.wandered).toBe(false)
  })
})

describe('tabLabel', () => {
  it('prefers the title, then the address, then New Tab', () => {
    expect(tabLabel({ title: 'Inbox', url: 'https://mail.test' })).toBe('Inbox')
    expect(tabLabel({ title: '', url: 'https://www.mail.test/a' })).toBe(
      'mail.test/a',
    )
    expect(
      tabLabel({ title: 'chrome://newtab/', url: 'chrome://newtab/' }),
    ).toBe('New Tab')
  })

  it('shows a rename in place of the title', () => {
    const page = { title: 'A', url: 'https://a.com' }
    expect(tabLabel(page, 'Mine')).toBe('Mine')
    expect(tabLabel(page, '')).toBe('A')
    expect(tabLabel(page, undefined)).toBe('A')
  })
})
