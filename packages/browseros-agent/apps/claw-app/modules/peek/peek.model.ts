/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * When a link click opens a Peek (Arc's floating preview) instead of
 * navigating. The content script feeds it each click; kept pure so the rules
 * are tested without a page.
 */

export interface PeekClick {
  button: number
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  defaultPrevented: boolean
}

export interface PeekContext {
  /** The page is a space's pinned tab, where Arc peeks every outside link. */
  pinned: boolean
  /** The page is already in a Peek or quick-link window. */
  inPopup: boolean
}

/** Second-level labels used under a country code, as in bbc.co.uk. */
const SHARED_SECOND_LEVEL = new Set([
  'co',
  'com',
  'net',
  'org',
  'ac',
  'gov',
  'edu',
  'or',
  'ne',
  'go',
])

/**
 * A URL's site: its host without subdomains, close to the registrable
 * domain. An approximation of the public suffix list, enough to tell "same
 * site" for links.
 */
export function siteOf(url: string): string {
  let host: string
  try {
    host = new URL(url).hostname.toLowerCase()
  } catch {
    return ''
  }
  const labels = host.split('.').filter(Boolean)
  if (labels.length <= 2) return labels.join('.')
  const [second, top] = labels.slice(-2)
  const keep = top.length === 2 && SHARED_SECOND_LEVEL.has(second) ? 3 : 2
  return labels.slice(-keep).join('.')
}

export function shouldPeek(
  click: PeekClick,
  linkUrl: string,
  pageUrl: string,
  context: PeekContext,
): boolean {
  if (click.defaultPrevented || click.button !== 0) return false
  if (click.ctrlKey || click.metaKey || click.altKey) return false
  if (context.inPopup) return false
  if (!/^https?:\/\//i.test(linkUrl)) return false
  const site = siteOf(linkUrl)
  if (!site || site === siteOf(pageUrl)) return false
  return click.shiftKey || context.pinned
}

export interface WindowBox {
  left: number
  top: number
  width: number
  height: number
}

/** A Peek covers this share of the window it was opened from, centred. */
export const PEEK_SHARE = 0.7

export function peekBounds(source: Partial<WindowBox>): WindowBox {
  const width = Math.round((source.width ?? 1280) * PEEK_SHARE)
  const height = Math.round((source.height ?? 800) * PEEK_SHARE)
  return {
    width,
    height,
    left: Math.round((source.left ?? 0) + ((source.width ?? 1280) - width) / 2),
    top: Math.round((source.top ?? 0) + ((source.height ?? 800) - height) / 2),
  }
}
