/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * What GoatBrowser's command bar (Ctrl+T, Arc's command bar) lists for what
 * the person typed. The page gathers candidates from tabs, the space's pins,
 * history, bookmarks and the actions it knows; this module only orders and
 * trims them, so the ranking is tested without a browser.
 */

export interface CommandItem {
  id: string
  kind: 'action' | 'tab' | 'pinned' | 'history' | 'bookmark' | 'search'
  title: string
  detail?: string
  url?: string
  tabId?: number
  actionId?: string
}

/** Open tabs first: switching to what is open beats opening it again. */
const KIND_ORDER: Record<CommandItem['kind'], number> = {
  action: 0,
  tab: 1,
  pinned: 2,
  history: 3,
  bookmark: 4,
  search: 5,
}

/** 0 title starts with it, 1 title contains it, 2 address contains it. */
function matchTier(query: string, item: CommandItem): number | null {
  const title = item.title.toLocaleLowerCase()
  if (title.startsWith(query)) return 0
  if (title.includes(query)) return 1
  if (item.url?.toLocaleLowerCase().includes(query)) return 2
  return null
}

export function rankItems(
  query: string,
  items: readonly CommandItem[],
  limit = 8,
): CommandItem[] {
  const needle = query.trim().toLocaleLowerCase()
  const scored = items.flatMap((item, index) => {
    const tier = needle ? matchTier(needle, item) : 0
    return tier === null ? [] : [{ item, tier, index }]
  })
  scored.sort(
    (a, b) =>
      a.tier - b.tier ||
      KIND_ORDER[a.item.kind] - KIND_ORDER[b.item.kind] ||
      a.index - b.index,
  )
  const seen = new Set<string>()
  const ranked: CommandItem[] = []
  for (const { item } of scored) {
    if (item.url) {
      if (seen.has(item.url)) continue
      seen.add(item.url)
    }
    ranked.push(item)
    if (ranked.length >= limit) break
  }
  return ranked
}

/** The last row: search for the text, or go to it when it is an address. */
export function searchItem(query: string): CommandItem | null {
  const text = query.trim()
  return text ? { id: 'search', kind: 'search', title: text } : null
}
