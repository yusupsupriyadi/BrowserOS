/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Ellipsis, Globe, X } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Favicon } from '@/components/favicon/Favicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import {
  MenuSlotProvider,
  useContextMenuArea,
  useMenuSlot,
} from './context-menu-area'

/**
 * One sidebar line (design page 07, "Tab"): a 16px icon, the title in 13px,
 * and its actions at the right end, shown on hover and keyboard focus. The
 * line on screen takes the card surface, so it reads as joined to the page.
 */
export function SidebarRow({
  icon,
  label,
  active = false,
  muted = false,
  onActivate,
  actions,
  trailing,
  editing,
  className,
  ...aria
}: {
  icon: ReactNode
  label: ReactNode
  active?: boolean
  muted?: boolean
  onActivate: () => void
  actions?: ReactNode
  /** Shown at the end at all times, such as when an archived tab closed. */
  trailing?: ReactNode
  /** Replaces the label with an inline field while renaming. */
  editing?: ReactNode
  className?: string
  'aria-expanded'?: boolean
  'aria-label'?: string
}) {
  // A right-click on the row opens its "…" menu, when it has one.
  const { slot, onContextMenu } = useContextMenuArea()
  return (
    <MenuSlotProvider value={slot}>
      <li
        onContextMenu={editing ? undefined : onContextMenu}
        className={cn(
          'group/row relative flex h-9 items-center rounded-lg transition-colors',
          active ? 'bg-card' : 'hover:bg-card/60',
          className,
        )}
      >
        {editing ?? (
          <button
            type="button"
            onClick={onActivate}
            aria-current={active ? 'page' : undefined}
            aria-expanded={aria['aria-expanded']}
            aria-label={aria['aria-label']}
            className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg pr-1 pl-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden
              className="grid size-4 shrink-0 place-items-center"
            >
              {icon}
            </span>
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-[13px] leading-5',
                muted ? 'text-muted-foreground' : 'text-sidebar-foreground',
              )}
            >
              {label}
            </span>
          </button>
        )}
        {trailing && !editing ? (
          <span className="shrink-0 whitespace-nowrap pr-2.5 text-[12px] text-muted-foreground leading-4">
            {trailing}
          </span>
        ) : null}
        {actions && !editing ? (
          <span className="flex shrink-0 items-center pr-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover/row:opacity-100 has-[[data-popup-open]]:opacity-100">
            {actions}
          </span>
        ) : null}
      </li>
    </MenuSlotProvider>
  )
}

/** A 24px icon button at the end of a row. */
export function RowButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-6 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  )
}

export function CloseButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <RowButton label={label} onClick={onClick}>
      <X aria-hidden className="size-3.5" />
    </RowButton>
  )
}

/**
 * The "…" menu at the end of a row; its items come from the caller. It also
 * opens at the pointer when its row (or the area around it) is right-clicked.
 */
export function SidebarRowMenu({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const slot = useMenuSlot()
  const [open, setOpen] = useState(false)
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null)
  // Read when the menu closes: a pointer-opened menu does not send focus to
  // the hidden "…" button unless it was closed from the keyboard.
  const openedAtPoint = useRef(false)

  useEffect(() => {
    if (!slot) return
    const openAt = (at: { x: number; y: number }) => {
      openedAtPoint.current = true
      setPoint(at)
      setOpen(true)
    }
    slot.current = openAt
    return () => {
      if (slot.current === openAt) slot.current = null
    }
  }, [slot])

  const anchor = point
    ? {
        getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0),
      }
    : undefined

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next && !openedAtPoint.current) setPoint(null)
      }}
      onOpenChangeComplete={(next) => {
        if (next) return
        openedAtPoint.current = false
        setPoint(null)
      }}
    >
      <DropdownMenuTrigger
        aria-label={label}
        title={label}
        className="grid size-6 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:bg-muted"
      >
        <Ellipsis aria-hidden className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={anchor ? 'start' : 'end'}
        sideOffset={anchor ? 2 : 4}
        anchor={anchor}
        finalFocus={(closeType) =>
          !openedAtPoint.current || closeType === 'keyboard'
        }
        className="w-52 text-[13px]"
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * A page's icon: the open tab's own favicon when there is one, else the
 * browser's cached icon for the address, else a globe.
 */
export function PageIcon({
  url,
  favIconUrl,
}: {
  url?: string
  favIconUrl?: string
}) {
  const [broken, setBroken] = useState(false)
  if (favIconUrl && !broken && !favIconUrl.startsWith('chrome://')) {
    return (
      <img
        src={favIconUrl}
        alt=""
        className="size-4 rounded-[3px]"
        onError={() => setBroken(true)}
      />
    )
  }
  if (url && /^https?:\/\//.test(url)) {
    return (
      <Favicon
        site={url}
        size={32}
        className="size-4 rounded-[3px]"
        fallback={
          <Globe aria-hidden className="size-4 text-muted-foreground" />
        }
      />
    )
  }
  return <Globe aria-hidden className="size-4 text-muted-foreground" />
}

/**
 * The field that stands in for a row's label while renaming: Enter or
 * leaving the field saves, Escape keeps the old name.
 */
export function RenameField({
  value,
  label,
  onSave,
  onCancel,
  icon,
  problem,
}: {
  value: string
  label: string
  onSave: (next: string) => void
  onCancel: () => void
  icon?: ReactNode
  /** Why the current text cannot be saved, shown under the field. */
  problem?: (next: string) => string | null
}) {
  const [text, setText] = useState(value)
  const ref = useRef<HTMLInputElement>(null)
  const done = useRef(false)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  const error = problem?.(text) ?? null
  const save = () => {
    if (done.current) return
    done.current = true
    if (error || text.trim() === value) onCancel()
    else onSave(text)
  }
  return (
    <span className="flex h-full min-w-0 flex-1 items-center gap-2.5 pr-1 pl-2.5">
      {icon ? (
        <span aria-hidden className="grid size-4 shrink-0 place-items-center">
          {icon}
        </span>
      ) : null}
      <span className="relative min-w-0 flex-1">
        <input
          ref={ref}
          value={text}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'rename-problem' : undefined}
          onChange={(event) => setText(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              if (!error) save()
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              done.current = true
              onCancel()
            }
          }}
          className={cn(
            'h-7 w-full rounded-md border bg-card px-2 text-[13px] text-foreground outline-none focus-visible:ring-2',
            error
              ? 'border-red-ink focus-visible:ring-red-ink/40'
              : 'border-ring focus-visible:ring-ring/40',
          )}
        />
        {error ? (
          <span
            id="rename-problem"
            role="alert"
            className="absolute top-full left-0 z-10 mt-1 rounded-md bg-popover px-2 py-1 text-[12px] text-red-ink shadow-md"
          >
            {error}
          </span>
        ) : null}
      </span>
    </span>
  )
}
