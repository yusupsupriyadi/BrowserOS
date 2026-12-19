/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { BrowserOSImportSource } from '../browseros-onboarding-api'
import type { ChatAction, DockItem } from '../onboarding-chat'

export interface ReplyDockProps {
  items: readonly DockItem[]
  visible: boolean
  /** Runs inside the click handler: `import` must reach Chromium on this stack. */
  onAction: (action: ChatAction, label: string) => void
  onPickSource: (sourceId: string) => void
}

/**
 * The only place the person acts. A quiet reply with a lead-in ("Already set
 * up? Reconnect") reads as a link pinned left under the text column; the rest
 * line up on the right, the real choice last.
 */
export function ReplyDock({
  items,
  visible,
  onAction,
  onPickSource,
}: ReplyDockProps) {
  const shown = visible ? items : []
  const links = shown.filter(
    (item): item is ReplyItem => item.kind === 'quiet' && Boolean(item.prefix),
  )
  const main = shown.filter(
    (item) => !(item.kind === 'quiet' && Boolean(item.prefix)),
  )
  return (
    <div className="relative z-20 mt-9 ml-16 flex h-9 shrink-0 items-center justify-end gap-2">
      {links.map((item) => (
        <DockButton key={item.label} item={item} onAction={onAction} />
      ))}
      {main.length > 0 && (
        <div className="flex animate-fade-up items-center gap-2">
          {main.map((item) =>
            item.kind === 'profile' ? (
              <ProfileChip
                key="profile"
                sources={item.sources}
                selectedId={item.selectedId}
                onPick={onPickSource}
              />
            ) : (
              <DockButton key={item.label} item={item} onAction={onAction} />
            ),
          )}
        </div>
      )}
    </div>
  )
}

type ReplyItem = Exclude<DockItem, { kind: 'profile' }>

/** Solid 2 px ring with a card-coloured gap: it reads on the violet fill too. */
const FOCUS_RING =
  'focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'

function DockButton({
  item,
  onAction,
}: {
  item: ReplyItem
  onAction: ReplyDockProps['onAction']
}) {
  if (item.kind === 'quiet' && item.prefix) {
    return (
      <button
        type="button"
        onClick={() => onAction(item.action, item.label)}
        className={cn(
          'group mr-auto inline-flex h-9 animate-fade-up items-center gap-1 whitespace-nowrap rounded-md text-[13px] leading-5 outline-none',
          FOCUS_RING,
        )}
      >
        <span className="text-muted-foreground">{item.prefix}</span>
        <span className="text-accent-ink underline-offset-2 group-hover:underline group-active:text-foreground">
          {item.label}
        </span>
      </button>
    )
  }
  const variant =
    item.kind === 'primary'
      ? 'default'
      : item.kind === 'secondary'
        ? 'outline'
        : 'ghost'
  return (
    <Button
      type="button"
      variant={variant}
      disabled={item.disabled}
      onClick={() => onAction(item.action, item.label)}
      className={cn(
        'h-9 rounded-lg px-2.5 font-medium text-[14px] leading-[21px]',
        FOCUS_RING,
        // The design's hover (primary at 80%) drops white text to 4.0:1;
        // accent-ink keeps it at 7.3:1.
        item.kind === 'primary' && 'hover:bg-accent-ink',
        item.kind === 'quiet' && 'text-foreground',
      )}
    >
      {item.label}
    </Button>
  )
}

const AVATAR_TONES = [
  'bg-accent-tint text-accent-ink',
  'bg-primary text-primary-foreground',
  'bg-muted text-foreground',
]

function SourceAvatar({
  source,
  index,
  className,
}: {
  source: BrowserOSImportSource
  index: number
  className?: string
}) {
  const letter = (source.profileName || source.browserName || '?')
    .charAt(0)
    .toUpperCase()
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold',
        AVATAR_TONES[index % AVATAR_TONES.length],
        className,
      )}
    >
      {letter}
    </span>
  )
}

interface ProfileChipProps {
  sources: readonly BrowserOSImportSource[]
  selectedId: string
  onPick: (sourceId: string) => void
}

/**
 * Names the source by Chromium's `displayName` ("Google Chrome - Work"). One
 * profile is the common case: then the chip is a plain label with no chevron.
 */
function ProfileChip({ sources, selectedId, onPick }: ProfileChipProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selectedIndex = Math.max(
    0,
    sources.findIndex((source) => source.id === selectedId),
  )
  const selected = sources[selectedIndex]
  const single = sources.length <= 1

  useEffect(() => {
    if (!open) return
    const close = (event: Event) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !wrapRef.current?.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  if (!selected) return null
  const label = (
    <>
      <SourceAvatar
        source={selected}
        index={selectedIndex}
        className="size-[22px] text-[12px] leading-4"
      />
      <span className="min-w-0 flex-1 truncate text-left">
        {selected.displayName}
      </span>
    </>
  )
  // The design's 232 px chip; longer profile names grow it up to 320 px
  // before they ellipsize (the full name stays in the tooltip).
  const chip =
    'flex h-8 min-w-[232px] max-w-[320px] items-center gap-2 whitespace-nowrap rounded-lg border border-input bg-card pl-1.5 text-[13px] text-foreground leading-5'

  if (single) {
    return (
      <div className={cn(chip, 'pr-3')} title={selected.displayName}>
        {label}
      </div>
    )
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        title={selected.displayName}
        onClick={() => setOpen(!open)}
        className={cn(
          chip,
          'pr-2.5 outline-none transition-colors hover:bg-muted active:bg-accent-tint',
          FOCUS_RING,
          open && 'border-primary',
        )}
      >
        {label}
        <ChevronDown
          aria-hidden
          className={cn(
            'size-3.5 shrink-0 text-muted-foreground transition-transform duration-300',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        // Sized to the longest displayName, so names read whole; only past
        // the cap do they ellipsize, with the full name as a tooltip. The
        // height is capped too: the menu opens upward inside an overflow-
        // hidden page, so a long profile list scrolls rather than leaving it.
        // It is the one floating layer here, so it alone carries a shadow.
        <div className="absolute right-0 bottom-[calc(100%+8px)] flex max-h-[min(60vh,360px)] w-max min-w-[260px] max-w-[min(460px,calc(100vw-32px))] animate-fade-up flex-col rounded-xl border border-border bg-popover p-1.5 shadow-pop">
          <div className="shrink-0 px-2.5 pt-1.5 pb-1 font-semibold text-[12px] text-muted-foreground leading-4">
            Pick a profile
          </div>
          <div
            id={listId}
            role="listbox"
            aria-label="Pick a profile"
            className="min-h-0 overflow-y-auto"
          >
            {sources.map((source, index) => {
              const isSelected = source.id === selected.id
              return (
                <button
                  key={source.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  title={source.displayName}
                  onClick={() => {
                    onPick(source.id)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[14px] text-foreground leading-[21px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                    isSelected ? 'bg-accent-tint font-medium' : 'font-normal',
                  )}
                >
                  <SourceAvatar
                    source={source}
                    index={index}
                    className="size-[22px] text-[12px] leading-4"
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {source.displayName}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px]',
                      isSelected ? 'border-primary' : 'border-input',
                    )}
                  >
                    {isSelected && (
                      <span className="size-2 rounded-full bg-primary" />
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
