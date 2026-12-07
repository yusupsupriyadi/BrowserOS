import { describe, expect, it } from 'bun:test'
import {
  addFavorite,
  addFolder,
  addSpace,
  archiveTab,
  createDefaultState,
  isPinnedUrl,
  moveSpace,
  moveToFolder,
  parseArchive,
  parseState,
  pinnedTree,
  pinTab,
  removeFavorite,
  removeSpace,
  renamePinned,
  renameSpace,
  spaceNameProblem,
  toggleFolder,
  unpin,
  urlKey,
} from './spaces.model'
import { MAX_FAVORITES, MAX_SPACES } from './spaces.types'

describe('the default state', () => {
  it('starts with one Personal space, switched off', () => {
    const state = createDefaultState()
    expect(state.enabled).toBe(false)
    expect(state.spaces.map((space) => [space.name, space.icon])).toEqual([
      ['Personal', 'user'],
    ])
    expect(state.lastSpaceId).toBe(state.spaces[0].id)
    expect(state.pinned[state.spaces[0].id]).toEqual([])
  })
})

describe('parseState', () => {
  it('falls back to the default for anything that is not a saved state', () => {
    for (const raw of [undefined, null, 'x', { version: 2 }, { version: 1 }]) {
      expect(parseState(raw).spaces[0].name).toBe('Personal')
    }
  })

  it('keeps good entries and drops broken ones', () => {
    const state = parseState({
      version: 1,
      enabled: true,
      spaces: [
        { id: 'a', name: 'Work', icon: 'briefcase' },
        { id: 'b', name: '' },
        { id: 'c', name: 'Study', icon: 'not-an-icon' },
      ],
      lastSpaceId: 'gone',
      favorites: [{ id: 'f', url: 'https://example.com' }, { id: 'g' }],
      pinned: {
        a: [
          { kind: 'tab', id: 't', url: 'https://a.test', title: 'A' },
          { kind: 'tab', id: 'u' },
          { kind: 'folder', id: 'd', name: 'Docs', open: 1 },
        ],
      },
    })
    expect(state.enabled).toBe(true)
    expect(state.spaces.map((space) => [space.name, space.icon])).toEqual([
      ['Work', 'briefcase'],
      ['Study', 'user'],
    ])
    expect(state.lastSpaceId).toBe('a')
    expect(state.favorites).toEqual([
      { id: 'f', url: 'https://example.com', title: 'https://example.com' },
    ])
    expect(state.pinned.a).toEqual([
      { kind: 'tab', id: 't', url: 'https://a.test', title: 'A' },
      { kind: 'folder', id: 'd', name: 'Docs', open: true },
    ])
    expect(state.pinned.c).toEqual([])
  })
})

describe('urlKey', () => {
  it('treats a fragment and a trailing slash as the same page', () => {
    expect(urlKey('https://a.test/docs/#intro')).toBe(
      urlKey('https://a.test/docs'),
    )
    expect(urlKey('https://a.test/?q=1')).toBe('https://a.test?q=1')
    expect(urlKey('not a url')).toBe('not a url')
  })
})

describe('space names', () => {
  it('asks for a name that is present, short and not taken', () => {
    const state = createDefaultState()
    expect(spaceNameProblem(state, '  ')).toBe('Give the space a name.')
    expect(spaceNameProblem(state, 'x'.repeat(33))).toBe(
      'Keep it to 32 characters.',
    )
    expect(spaceNameProblem(state, 'personal')).toBe(
      'Another space already has this name.',
    )
    expect(spaceNameProblem(state, 'Personal', state.spaces[0].id)).toBeNull()
    expect(spaceNameProblem(state, 'Work')).toBeNull()
  })

  it('renames only to a valid name, trimmed', () => {
    const state = createDefaultState()
    const id = state.spaces[0].id
    expect(renameSpace(state, id, '  Home  ').spaces[0].name).toBe('Home')
    expect(renameSpace(state, id, '').spaces[0].name).toBe('Personal')
  })
})

describe('adding and removing spaces', () => {
  it('names a new space after the first free number and picks an unused icon', () => {
    let state = createDefaultState()
    const first = addSpace(state)
    state = first.state
    expect(first.space?.name).toBe('Space 2')
    expect(first.space?.icon).toBe('briefcase')
    expect(state.pinned[first.space?.id ?? '']).toEqual([])
    const second = addSpace(state, { name: 'Study', icon: 'book-open' })
    expect(second.space).toMatchObject({ name: 'Study', icon: 'book-open' })
  })

  it('stops at the limit', () => {
    let state = createDefaultState()
    for (let i = 1; i < MAX_SPACES; i++) state = addSpace(state).state
    expect(state.spaces).toHaveLength(MAX_SPACES)
    expect(addSpace(state).space).toBeNull()
  })

  it('never removes the last space, and moves the default off a removed one', () => {
    const single = createDefaultState()
    expect(removeSpace(single, single.spaces[0].id)).toBe(single)
    const { state, space } = addSpace(single)
    const withLast = { ...state, lastSpaceId: space?.id ?? '' }
    const removed = removeSpace(withLast, space?.id ?? '')
    expect(removed.spaces).toHaveLength(1)
    expect(removed.lastSpaceId).toBe(single.spaces[0].id)
    expect(removed.pinned[space?.id ?? '']).toBeUndefined()
  })

  it('moves a space left and right within bounds', () => {
    let state = createDefaultState()
    state = addSpace(state, { name: 'Work' }).state
    const work = state.spaces[1].id
    const moved = moveSpace(state, work, -1)
    expect(moved.spaces.map((space) => space.name)).toEqual([
      'Work',
      'Personal',
    ])
    expect(moveSpace(moved, work, -1)).toBe(moved)
  })
})

describe('favourites', () => {
  it('adds a page once and drops it again', () => {
    let state = createDefaultState()
    state = addFavorite(state, { title: 'Mail', url: 'https://mail.test/' })
    state = addFavorite(state, { title: 'Mail', url: 'https://mail.test#x' })
    expect(state.favorites).toHaveLength(1)
    state = removeFavorite(state, state.favorites[0].id)
    expect(state.favorites).toEqual([])
  })

  it('keeps to the grid limit', () => {
    let state = createDefaultState()
    for (let i = 0; i < MAX_FAVORITES + 2; i++) {
      state = addFavorite(state, { title: `${i}`, url: `https://${i}.test` })
    }
    expect(state.favorites).toHaveLength(MAX_FAVORITES)
  })
})

describe('pinned tabs and folders', () => {
  const setup = () => {
    const state = createDefaultState()
    return { state, space: state.spaces[0].id }
  }

  it('pins a page once per space', () => {
    const { state, space } = setup()
    let next = pinTab(state, space, { title: 'Docs', url: 'https://d.test' })
    next = pinTab(next, space, { title: 'Docs', url: 'https://d.test/' })
    expect(next.pinned[space]).toHaveLength(1)
    expect(isPinnedUrl(next, space, 'https://d.test#top')).toBe(true)
  })

  it('files tabs into folders and lifts them out when the folder goes', () => {
    const { state, space } = setup()
    let next = pinTab(state, space, { title: 'A', url: 'https://a.test' })
    next = pinTab(next, space, { title: 'B', url: 'https://b.test' })
    const made = addFolder(next, space, 'Research')
    next = made.state
    const [a] = next.pinned[space].filter((entry) => entry.kind === 'tab')
    next = moveToFolder(next, space, a.id, made.folder.id)
    expect(pinnedTree(next.pinned[space]).map(describeNode)).toEqual([
      'Research[A]',
      'B',
    ])
    next = toggleFolder(next, space, made.folder.id)
    expect(next.pinned[space][0]).toMatchObject({ open: false })
    next = renamePinned(next, space, made.folder.id, 'Reading')
    next = unpin(next, space, made.folder.id)
    expect(pinnedTree(next.pinned[space]).map(describeNode)).toEqual(['A', 'B'])
  })

  it('ignores a move into a folder that does not exist', () => {
    const { state, space } = setup()
    const next = pinTab(state, space, { title: 'A', url: 'https://a.test' })
    const [a] = next.pinned[space]
    expect(moveToFolder(next, space, a.id, 'missing').pinned[space]).toEqual(
      next.pinned[space],
    )
  })
})

describe('the archive', () => {
  it('keeps the newest close of each page first', () => {
    let archive = archiveTab([], {
      title: 'A',
      url: 'https://a.test',
      spaceName: 'Personal',
      closedAt: 1,
    })
    archive = archiveTab(archive, {
      title: 'B',
      url: 'https://b.test',
      spaceName: 'Work',
      closedAt: 2,
    })
    archive = archiveTab(archive, {
      title: 'A again',
      url: 'https://a.test/',
      spaceName: 'Personal',
      closedAt: 3,
    })
    expect(archive.map((entry) => entry.title)).toEqual(['A again', 'B'])
  })

  it('reads only well-formed entries back', () => {
    expect(
      parseArchive([
        { id: '1', url: 'https://a.test', closedAt: 5, spaceName: 'Work' },
        { id: '2', url: 'https://b.test' },
        'junk',
      ]),
    ).toEqual([
      {
        id: '1',
        url: 'https://a.test',
        title: 'https://a.test',
        spaceName: 'Work',
        closedAt: 5,
      },
    ])
  })
})

function describeNode(node: ReturnType<typeof pinnedTree>[number]): string {
  if ('folder' in node) {
    return `${node.folder.name}[${node.tabs.map((tab) => tab.title).join(',')}]`
  }
  return node.title
}
