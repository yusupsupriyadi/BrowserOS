/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'bun:test'
import { pickMediaTab } from './spaces.media'

const tab = (id: number, extra: Partial<chrome.tabs.Tab> = {}) =>
  ({
    id,
    windowId: 1,
    title: `Tab ${id}`,
    url: `https://example.com/${id}`,
    audible: false,
    ...extra,
  }) as chrome.tabs.Tab

describe('pickMediaTab', () => {
  it('is empty when no tab has played sound', () => {
    expect(pickMediaTab([tab(1), tab(2)], undefined)).toBeNull()
  })

  it('takes the audible tab', () => {
    const picked = pickMediaTab([tab(1), tab(2, { audible: true })], undefined)
    expect(picked?.id).toBe(2)
    expect(picked?.audible).toBe(true)
  })

  it('keeps showing the last tab after it goes quiet, so it can resume', () => {
    const picked = pickMediaTab([tab(1), tab(2)], 2)
    expect(picked?.id).toBe(2)
    expect(picked?.audible).toBe(false)
  })

  it('moves to a tab that starts playing after the shown one went quiet', () => {
    expect(pickMediaTab([tab(1, { audible: true }), tab(2)], 2)?.id).toBe(1)
  })

  it('stays on the shown tab while it is still audible', () => {
    const tabs = [tab(1, { audible: true }), tab(2, { audible: true })]
    expect(pickMediaTab(tabs, 2)?.id).toBe(2)
  })

  it('drops a closed tab', () => {
    expect(pickMediaTab([tab(1)], 2)).toBeNull()
  })

  it('reports mute and falls back to the address for an untitled tab', () => {
    const picked = pickMediaTab(
      [tab(3, { audible: true, title: '', mutedInfo: { muted: true } })],
      undefined,
    )
    expect(picked?.muted).toBe(true)
    expect(picked?.title).toBe('https://example.com/3')
  })
})
