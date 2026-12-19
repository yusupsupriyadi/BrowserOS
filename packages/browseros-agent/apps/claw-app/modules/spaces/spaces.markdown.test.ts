import { describe, expect, it } from 'bun:test'
import { spaceAsMarkdown } from './spaces.markdown'
import { createDefaultState } from './spaces.model'
import type { PinnedTab, SpacesState } from './spaces.types'

describe('spaceAsMarkdown', () => {
  it('renders a space with no pins and no tabs as just the heading', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = state.spaces[0]

    const markdown = spaceAsMarkdown(state, space)

    expect(markdown).toBe(`# ${space.name}\n`)
  })

  it('renders pinned tabs as a Markdown list with links', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = { ...state.spaces[0], name: 'Example' }
    state.spaces[0] = space
    state.pinned[space.id] = [
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://example.org/',
        title: 'Example',
        folderId: null,
      } as unknown as PinnedTab,
      {
        kind: 'tab',
        id: 'pin-2',
        url: 'https://github.com/',
        title: 'GitHub',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    const markdown = spaceAsMarkdown(state, space)

    expect(markdown).toContain('# Example\n')
    expect(markdown).toContain('- [Example](https://example.org/)\n')
    expect(markdown).toContain('- [GitHub](https://github.com/)\n')
  })

  it('nests pins in folders', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = { ...state.spaces[0], name: 'Example' }
    state.spaces[0] = space
    const folderId = 'folder-1'
    state.pinned[space.id] = [
      {
        kind: 'folder',
        id: folderId,
        name: 'Tools',
        open: false,
      },
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://example.org/',
        title: 'Example',
        folderId,
      } as unknown as PinnedTab,
      {
        kind: 'tab',
        id: 'pin-2',
        url: 'https://github.com/',
        title: 'GitHub',
        folderId,
      } as unknown as PinnedTab,
      {
        kind: 'tab',
        id: 'pin-3',
        url: 'https://google.com/',
        title: 'Search',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    const markdown = spaceAsMarkdown(state, space)

    expect(markdown).toContain('# Example\n')
    expect(markdown).toContain('- Tools\n')
    expect(markdown).toContain('  - [Example](https://example.org/)\n')
    expect(markdown).toContain('  - [GitHub](https://github.com/)\n')
    expect(markdown).toContain('- [Search](https://google.com/)\n')
  })

  it('renders today tabs as "Today" section', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = { ...state.spaces[0], name: 'Example' }
    state.spaces[0] = space

    const markdown = spaceAsMarkdown(state, space, [
      {
        id: 1,
        url: 'https://example.org/',
        title: 'Example',
      } as chrome.tabs.Tab,
      { id: 2, url: 'https://google.com/', title: 'Search' } as chrome.tabs.Tab,
    ])

    expect(markdown).toContain('# Example\n')
    expect(markdown).toContain('## Today\n')
    expect(markdown).toContain('- [Example](https://example.org/)')
    expect(markdown).toContain('- [Search](https://google.com/)')
  })

  it('escapes Markdown special characters in titles', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = state.spaces[0]
    state.pinned[space.id] = [
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://example.org/',
        title: 'Example [with] *special* characters',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    const markdown = spaceAsMarkdown(state, space)

    expect(markdown).toContain(
      '- [Example \\[with\\] \\*special\\* characters](https://example.org/)\n',
    )
  })

  it('leaves ordinary punctuation alone and keeps odd URLs intact', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = state.spaces[0]
    state.pinned[space.id] = [
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://en.wikipedia.org/wiki/Goat_(animal)',
        title: 'Goat - Wikipedia.org!',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    expect(spaceAsMarkdown(state, space)).toContain(
      '- [Goat - Wikipedia.org!](<https://en.wikipedia.org/wiki/Goat_(animal)>)\n',
    )
  })

  it('handles empty folder', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = state.spaces[0]
    const folderId = 'folder-1'
    state.pinned[space.id] = [
      {
        kind: 'folder',
        id: folderId,
        name: 'Empty Folder',
        open: false,
      },
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://example.org/',
        title: 'Example',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    const markdown = spaceAsMarkdown(state, space)

    expect(markdown).toContain('- Empty Folder\n')
    expect(markdown).toContain('- [Example](https://example.org/)\n')
  })

  it('combines pins and today tabs in correct order', () => {
    const state: SpacesState = { ...createDefaultState(), enabled: true }
    const space = state.spaces[0]
    state.pinned[space.id] = [
      {
        kind: 'tab',
        id: 'pin-1',
        url: 'https://github.com/',
        title: 'GitHub',
        folderId: null,
      } as unknown as PinnedTab,
    ]

    const markdown = spaceAsMarkdown(state, space, [
      { id: 1, url: 'https://google.com/', title: 'Search' } as chrome.tabs.Tab,
    ])

    const lines = markdown.split('\n')
    const pinIndex = lines.findIndex((line) => line.includes('GitHub'))
    const todayIndex = lines.indexOf('## Today')
    const searchIndex = lines.findIndex((line) => line.includes('Search'))

    expect(pinIndex).toBeLessThan(todayIndex)
    expect(todayIndex).toBeLessThan(searchIndex)
  })
})
