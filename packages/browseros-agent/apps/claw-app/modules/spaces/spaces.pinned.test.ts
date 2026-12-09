import { describe, expect, it } from 'bun:test'
import { createDefaultState, pinTab } from './spaces.model'
import { replacePinnedUrl } from './spaces.pinned'
import type { PinnedTab } from './spaces.types'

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
