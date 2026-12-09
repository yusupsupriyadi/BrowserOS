import { describe, expect, it } from 'bun:test'
import {
  type CommandItem,
  defaultIndex,
  enterItem,
  rankItems,
  searchItem,
} from './command-bar.model'

const item = (
  id: string,
  kind: CommandItem['kind'],
  title: string,
  url?: string,
): CommandItem => ({ id, kind, title, url })

const items: CommandItem[] = [
  item('h1', 'history', 'GitHub pull requests', 'https://github.com/pulls'),
  item('a1', 'action', 'New folder'),
  item('t1', 'tab', 'My GitHub', 'https://github.com/me'),
  item('b1', 'bookmark', 'Docs about git', 'https://docs.test/git'),
  item('p1', 'pinned', 'Hub', 'https://hub.test'),
  item('t2', 'tab', 'Dup', 'https://github.com/pulls'),
  item('a2', 'action', 'Mute all tabs'),
]

describe('rankItems', () => {
  it('lists actions first when nothing is typed', () => {
    expect(
      rankItems('', items)
        .map((entry) => entry.id)
        .slice(0, 2),
    ).toEqual(['a1', 'a2'])
  })

  it('puts prefix matches above substring matches', () => {
    const ids = rankItems('git', items).map((entry) => entry.id)
    expect(ids.indexOf('h1')).toBeLessThan(ids.indexOf('t1'))
  })

  it('ranks tabs above pinned, history and bookmarks for the same kind of match', () => {
    const ids = rankItems('hub', items).map((entry) => entry.id)
    expect(ids[0]).toBe('p1')
    expect(ids.indexOf('t1')).toBeLessThan(ids.indexOf('h1'))
  })

  it('keeps one row per address, the first ranked (title matches beat address matches)', () => {
    const ids = rankItems('pull', items).map((entry) => entry.id)
    expect(ids.filter((id) => id === 'h1' || id === 't2')).toEqual(['h1'])
  })

  it('matches case-insensitively on the address too', () => {
    expect(rankItems('DOCS.TEST', items).map((entry) => entry.id)).toEqual([
      'b1',
    ])
  })

  it('stops at the limit', () => {
    expect(rankItems('', items, 3)).toHaveLength(3)
  })
})

describe('searchItem', () => {
  it('offers to search or go for typed text, nothing when empty', () => {
    expect(searchItem('  ')).toBeNull()
    expect(searchItem(' cats ')).toEqual({
      id: 'search',
      kind: 'search',
      title: 'cats',
    })
  })
})

describe('defaultIndex', () => {
  const action: CommandItem = {
    id: 'a',
    kind: 'action',
    title: 'Mute all tabs',
    actionId: 'mute-all',
  }
  const tab: CommandItem = {
    id: 't',
    kind: 'tab',
    title: 'Example Domain',
    url: 'https://example.com/',
    tabId: 3,
  }
  const history: CommandItem = {
    id: 'h',
    kind: 'history',
    title: 'Weather today',
    url: 'https://w.test/',
  }

  it('runs the typed text, not an action that happens to match', () => {
    const items = [action, searchItem('mute') as CommandItem]
    expect(items[defaultIndex('mute', items)].kind).toBe('search')
  })

  it('runs the typed text rather than an old history entry', () => {
    const items = [history, searchItem('weather') as CommandItem]
    expect(items[defaultIndex('weather', items)].kind).toBe('search')
  })

  it('switches to an open tab whose title starts with the text', () => {
    const items = [tab, searchItem('exa') as CommandItem]
    expect(items[defaultIndex('exa', items)].kind).toBe('tab')
  })

  it('starts at the top while nothing is typed', () => {
    expect(defaultIndex('', [action, tab])).toBe(0)
  })
})

describe('enterItem', () => {
  const tab: CommandItem = { id: 't', kind: 'tab', title: 'Example', tabId: 3 }
  it('uses the shown row when the results belong to the text', () => {
    expect(enterItem('exa', 'exa', [tab], 0)).toBe(tab)
  })

  it('opens what was typed when the results are still for older text', () => {
    expect(enterItem('example.com', 'example.co', [tab], 0)).toEqual({
      id: 'search',
      kind: 'search',
      title: 'example.com',
    })
  })

  it('runs nothing for empty text with no results yet', () => {
    expect(enterItem('', 'x', [], 0)).toBeUndefined()
  })
})
