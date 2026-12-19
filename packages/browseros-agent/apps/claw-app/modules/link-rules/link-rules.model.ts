/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Air Traffic Control (Arc's name for it): rules that send links arriving
 * from other apps into a chosen space. The app keeps the rules with space
 * ids; the browser, which routes the links, gets them as host + space name
 * (the space's tab group title) through a GoatBrowser pref.
 */

import { spaceById } from '@/modules/spaces/spaces.model'
import type { SpacesState } from '@/modules/spaces/spaces.types'

export interface LinkRule {
  id: string
  /** Matches this host and its subdomains. */
  host: string
  spaceId: string
}

export const LINK_RULES_KEY = 'goat.linkRules.v1'
/**
 * The host a rule is written for: lower case, no scheme, www, port or path.
 * A Unicode host (IDN) is stored in punycode, the form the browser compares
 * against, so `bücher.de` and `xn--bcher-kva.de` are the same rule.
 */
export function normalizeHost(input: string): string {
  const text = input.trim()
  if (!text) return ''
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text)
  let host: string
  try {
    // The WHATWG URL parser lower-cases the host and applies IDNA (punycode).
    host = new URL(hasScheme ? text : `https://${text}`).hostname
  } catch {
    // Not parseable as a URL (stray spaces, bad characters): keep the old
    // plain cleanup so the field still yields something the user can fix.
    const rest = hasScheme ? text.slice(text.indexOf('://') + 3) : text
    host = (rest.toLowerCase().split(/[/?#:]/)[0] ?? '').trim()
  }
  return host.startsWith('www.') ? host.slice(4) : host
}

export function ruleFor(
  host: string,
  rules: readonly LinkRule[],
): LinkRule | undefined {
  const normalized = normalizeHost(host)
  if (!normalized) return undefined
  return rules.find(
    (rule) => normalized === rule.host || normalized.endsWith(`.${rule.host}`),
  )
}

export function parseRules(raw: unknown): LinkRule[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((entry): LinkRule[] => {
    if (typeof entry !== 'object' || entry === null) return []
    const { id, host, spaceId } = entry as Record<string, unknown>
    if (typeof id !== 'string' || typeof spaceId !== 'string') return []
    const normalized = typeof host === 'string' ? normalizeHost(host) : ''
    return id && spaceId && normalized
      ? [{ id, host: normalized, spaceId }]
      : []
  })
}

/** A stored host as the user typed it: punycode labels shown in Unicode. */
export function displayHost(host: string): string {
  return host
    .split('.')
    .map((label) =>
      label.startsWith('xn--')
        ? (decodePunycode(label.slice(4)) ?? label)
        : label,
    )
    .join('.')
}

/**
 * RFC 3492 decoder for one label (without its `xn--` prefix). Extension pages
 * have no built-in punycode-to-Unicode API, and the URL parser only goes the
 * other way. Returns null for malformed input so the caller shows it raw.
 */
function decodePunycode(input: string): string | null {
  const base = 36
  const tMin = 1
  const tMax = 26
  const adapt = (delta: number, points: number, first: boolean) => {
    let d = first ? Math.floor(delta / 700) : delta >> 1
    d += Math.floor(d / points)
    let k = 0
    while (d > ((base - tMin) * tMax) >> 1) {
      d = Math.floor(d / (base - tMin))
      k += base
    }
    return k + Math.floor(((base - tMin + 1) * d) / (d + 38))
  }
  const digit = (code: number) =>
    code >= 48 && code <= 57
      ? code - 22
      : code >= 65 && code <= 90
        ? code - 65
        : code >= 97 && code <= 122
          ? code - 97
          : base
  const split = input.lastIndexOf('-')
  const output = split > 0 ? Array.from(input.slice(0, split)) : []
  let n = 128
  let bias = 72
  let i = 0
  for (let index = split > 0 ? split + 1 : 0; index < input.length; ) {
    const oldI = i
    let w = 1
    for (let k = base; ; k += base) {
      if (index >= input.length) return null
      const d = digit(input.charCodeAt(index++))
      if (d >= base) return null
      i += d * w
      const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias
      if (d < t) break
      w *= base - t
    }
    bias = adapt(i - oldI, output.length + 1, oldI === 0)
    n += Math.floor(i / (output.length + 1))
    i %= output.length + 1
    if (n > 0x10ffff) return null
    output.splice(i++, 0, String.fromCodePoint(n))
  }
  return output.join('')
}

/** The rules as the browser reads them: JSON of {host, space name}. */
export function browserRules(
  rules: readonly LinkRule[],
  state: SpacesState,
): string {
  return JSON.stringify(
    rules.flatMap((rule) => {
      const space = spaceById(state, rule.spaceId)
      return space ? [{ host: rule.host, space: space.name }] : []
    }),
  )
}
