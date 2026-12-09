/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  Bookmark,
  History,
  type LucideIcon,
  Pin,
  Search,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PageIcon } from '@/components/spaces/sidebar-rows'
import { gatherItems, runItem } from '@/modules/command-bar/command-bar.actions'
import {
  type CommandItem,
  defaultIndex,
  enterItem,
  rankItems,
  searchItem,
} from '@/modules/command-bar/command-bar.model'

const KIND_ICONS: Partial<Record<CommandItem['kind'], LucideIcon>> = {
  action: Zap,
  pinned: Pin,
  history: History,
  bookmark: Bookmark,
  search: Search,
}

const KIND_LABELS: Record<CommandItem['kind'], string> = {
  action: 'Action',
  tab: 'Open tab',
  pinned: 'Pinned',
  history: 'History',
  bookmark: 'Bookmark',
  search: 'Search or go',
}

/**
 * One box for addresses, searches, open tabs, pins, history, bookmarks and
 * sidebar actions. Arrow keys move, Enter acts, Escape closes without
 * leaving an empty tab behind.
 */
export function CommandBar() {
  const [windowId, setWindowId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<CommandItem[]>([])
  // The text the shown rows were found for; it trails `query` while the
  // next results load.
  const [shownQuery, setShownQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void chrome.windows.getCurrent().then((win) => {
      if (typeof win.id === 'number') setWindowId(win.id)
    })
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (windowId === null) return
    let alive = true
    void gatherItems(windowId, query).then((found) => {
      if (!alive) return
      const ranked = rankItems(query, found, 8)
      const search = searchItem(query)
      const next = search ? [...ranked, search] : ranked
      setItems(next)
      setShownQuery(query)
      setSelected(defaultIndex(query, next))
    })
    return () => {
      alive = false
    }
  }, [windowId, query])

  const choose = async (item: CommandItem | undefined) => {
    if (!item || windowId === null || busy) return
    setBusy(true)
    try {
      await runItem(item, windowId)
    } finally {
      window.close()
    }
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setSelected((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setSelected((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      void choose(enterItem(query, shownQuery, items, selected))
    } else if (event.key === 'Escape') {
      event.preventDefault()
      window.close()
    }
  }

  return (
    <div
      id="command-bar"
      className="flex w-[600px] flex-col bg-card text-foreground"
    >
      <div className="flex items-center gap-2 border-border border-b px-4">
        <Search aria-hidden className="size-4 text-muted-foreground" />
        <input
          ref={inputRef}
          id="command-bar-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search, type an address, or pick an action"
          aria-label="Search, type an address, or pick an action"
          aria-controls="command-bar-results"
          aria-activedescendant={
            items[selected] ? `command-${selected}` : undefined
          }
          role="combobox"
          aria-expanded={items.length > 0}
          className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div
        id="command-bar-results"
        role="listbox"
        aria-label="Results"
        className="flex max-h-[380px] flex-col overflow-y-auto p-1.5"
      >
        {items.map((item, index) => {
          const Icon = KIND_ICONS[item.kind]
          const active = index === selected
          return (
            <div
              key={item.id}
              id={`command-${index}`}
              role="option"
              tabIndex={-1}
              aria-selected={active}
              onMouseEnter={() => setSelected(index)}
              onMouseDown={(event) => {
                event.preventDefault()
                void choose(item)
              }}
              className={`flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-[13px] ${
                active ? 'bg-muted text-foreground' : 'text-foreground'
              }`}
            >
              <span className="grid size-4 shrink-0 place-items-center text-muted-foreground">
                {Icon ? (
                  <Icon aria-hidden className="size-4" />
                ) : (
                  <PageIcon url={item.url} />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              <span className="shrink-0 text-[12px] text-muted-foreground">
                {item.detail ?? KIND_LABELS[item.kind]}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
