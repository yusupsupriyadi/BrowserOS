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
/** The browser pref GoatBrowser reads when another app hands it a link. */
export const LINK_RULES_PREF = 'browseros.goat.link_rules'

/** The host a rule is written for: lower case, no scheme, www, port or path. */
export function normalizeHost(input: string): string {
  let text = input.trim().toLowerCase()
  const scheme = text.indexOf('://')
  if (scheme !== -1) text = text.slice(scheme + 3)
  text = text.split(/[/?#:]/)[0] ?? ''
  return text.startsWith('www.') ? text.slice(4) : text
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
