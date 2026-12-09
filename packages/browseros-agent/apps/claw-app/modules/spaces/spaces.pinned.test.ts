import { describe, expect, it } from 'bun:test'
import {
  addFolder,
  createDefaultState,
  moveToFolder,
  pinTab,
  toggleFolder,
} from './spaces.model'
import {
  folderLinks,
  moveToNewFolder,
  replacePinnedUrl,
  setAllFolders,
} from './spaces.pinned'
import type { PinnedTab, SpacesState } from './spaces.types'

function pinned() {
  const base = createDefaultState()
  const spaceId = base.spaces[0].id
  const state = pinTab(base, spaceId, { title: 'Docs', url: 'https://a.com' })
  const entry = state.pinned[spaceId][0] as PinnedTab
  return { state, spaceId, entry }
}

describe('replacePinnedUrl', () => {
  it('points the pin at a new page', () => {
    const { state, spaceId, entry } = pinned()
    const next = replacePinnedUrl(state, spaceId, entry.id, 'https://c.com/x')
    expect((next.pinned[spaceId][0] as PinnedTab).url).toBe('https://c.com/x')
  })

  it('ignores addresses that are not web pages', () => {
    const { state, spaceId, entry } = pinned()
    for (const url of ['javascript:x', 'not a url', 'chrome://settings']) {
      expect(replacePinnedUrl(state, spaceId, entry.id, url)).toBe(state)
    }
  })
})

function folderWithTabs() {
  const base = createDefaultState()
  const spaceId = base.spaces[0].id
  let state = pinTab(base, spaceId, { title: 'A', url: 'https://a.com' })
  state = pinTab(state, spaceId, { title: 'B', url: 'https://b.com' })
  const full = addFolder(state, spaceId, 'Full')
  state = full.state
  for (const title of ['A', 'B']) {
    const entry = state.pinned[spaceId].find(
      (candidate) => candidate.kind === 'tab' && candidate.title === title,
    )
    state = moveToFolder(state, spaceId, entry?.id ?? '', full.folder.id)
  }
  const empty = addFolder(state, spaceId, 'Empty')
  state = toggleFolder(empty.state, spaceId, empty.folder.id)
  return { state, spaceId, full: full.folder, empty: empty.folder }
}

describe('folder actions', () => {
  it('opens or closes every folder of a space at once', () => {
    const { state, spaceId } = folderWithTabs()
    const folderStates = (next: SpacesState) =>
      next.pinned[spaceId].flatMap((entry) =>
        entry.kind === 'folder' ? [entry.open] : [],
      )
    expect(folderStates(state)).toEqual([false, true])
    expect(folderStates(setAllFolders(state, spaceId, true))).toEqual([
      true,
      true,
    ])
    expect(folderStates(setAllFolders(state, spaceId, false))).toEqual([
      false,
      false,
    ])
  })

  it('copies a folder as plain links or a Markdown list', () => {
    const { state, spaceId, full } = folderWithTabs()
    expect(folderLinks(state, spaceId, full.id, 'plain')).toBe(
      'https://a.com\nhttps://b.com',
    )
    expect(folderLinks(state, spaceId, full.id, 'markdown')).toBe(
      '- [A](https://a.com)\n- [B](https://b.com)',
    )
  })

  it('copies nothing from an empty folder', () => {
    const { state, spaceId, empty } = folderWithTabs()
    expect(folderLinks(state, spaceId, empty.id, 'plain')).toBe('')
  })

  it('moves a pinned tab into a new folder of its own', () => {
    const base = pinned()
    const made = moveToNewFolder(base.state, base.spaceId, base.entry.id)
    const moved = made.state.pinned[base.spaceId].find(
      (entry) => entry.id === base.entry.id,
    ) as PinnedTab
    expect(moved.folderId).toBe(made.folderId)
    expect(
      made.state.pinned[base.spaceId].some(
        (entry) => entry.kind === 'folder' && entry.id === made.folderId,
      ),
    ).toBe(true)
  })
})
