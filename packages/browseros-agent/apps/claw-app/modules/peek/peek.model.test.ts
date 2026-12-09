import { describe, expect, it } from 'bun:test'
import { type PeekClick, peekBounds, shouldPeek, siteOf } from './peek.model'

const click = (over: Partial<PeekClick> = {}): PeekClick => ({
  button: 0,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  defaultPrevented: false,
  ...over,
})

const page = 'https://news.site.test/story'
const other = 'https://docs.other.test/page'
const normal = { pinned: false, inPopup: false }
const pinned = { pinned: true, inPopup: false }

describe('siteOf', () => {
  it('keeps the registrable part of a host', () => {
    expect(siteOf('https://a.b.example.com/x')).toBe('example.com')
    expect(siteOf('https://www.bbc.co.uk/news')).toBe('bbc.co.uk')
    expect(siteOf('not a url')).toBe('')
  })
})

describe('shouldPeek', () => {
  it('peeks a link to another site clicked with Shift', () => {
    expect(shouldPeek(click({ shiftKey: true }), other, page, normal)).toBe(
      true,
    )
  })

  it('peeks links to other sites from a pinned tab without Shift', () => {
    expect(shouldPeek(click(), other, page, pinned)).toBe(true)
  })

  it('leaves plain clicks in ordinary tabs alone', () => {
    expect(shouldPeek(click(), other, page, normal)).toBe(false)
  })

  it('leaves links within the same site alone', () => {
    const same = 'https://www.site.test/other'
    expect(shouldPeek(click({ shiftKey: true }), same, page, pinned)).toBe(
      false,
    )
  })

  it('leaves Ctrl, Cmd, Alt and middle clicks to the browser', () => {
    for (const over of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      expect(
        shouldPeek(click({ ...over, shiftKey: true }), other, page, pinned),
      ).toBe(false)
    }
  })

  it('never stacks a Peek inside a Peek or quick-link window', () => {
    expect(
      shouldPeek(click({ shiftKey: true }), other, page, {
        pinned: false,
        inPopup: true,
      }),
    ).toBe(false)
  })

  it('ignores clicks a page already handled and links that are not web pages', () => {
    expect(
      shouldPeek(
        click({ shiftKey: true, defaultPrevented: true }),
        other,
        page,
        normal,
      ),
    ).toBe(false)
    expect(
      shouldPeek(click({ shiftKey: true }), 'mailto:a@b.test', page, normal),
    ).toBe(false)
  })
})

describe('peekBounds', () => {
  it('centres a window at 70 % of the source window', () => {
    expect(
      peekBounds({ left: 100, top: 50, width: 1000, height: 800 }),
    ).toEqual({ left: 250, top: 170, width: 700, height: 560 })
  })
})
