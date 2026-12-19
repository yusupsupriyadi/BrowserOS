/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Check, LoaderCircle, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { BrowserOSImportItem } from '../browseros-onboarding-api'
import type { ChatBubble, ChatTurn } from '../onboarding-chat'
import type { ChatReveal } from '../use-chat-reveal'
import { FlightScene } from './FlightScene'
import { MacKeychainPreview } from './MacKeychainPreview'
import { NeoMark } from './NeoMark'

export interface ChatThreadProps {
  turns: readonly ChatTurn[]
  reveal: ChatReveal
  onToggleItem: (item: BrowserOSImportItem) => void
}

/**
 * The scrolling transcript. It always follows the newest line, and once older
 * lines scroll away a short fade at the top marks them as history.
 */
export function ChatThread({ turns, reveal, onToggleItem }: ChatThreadProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const scroller = scrollRef.current
    const track = trackRef.current
    if (!scroller || !track) return
    const followEnd = () => {
      const reduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      scroller.scrollTo({
        top: scroller.scrollHeight,
        behavior: reduced ? 'auto' : 'smooth',
      })
    }
    const observer = new ResizeObserver(followEnd)
    observer.observe(track)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="relative flex min-h-0 flex-col">
      {/* The side padding, cancelled by the negative margin, keeps focus
          rings on the chips from being clipped by the scroll box. */}
      <div
        ref={scrollRef}
        onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 2)}
        className="-mx-3.5 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* pt-14 puts the first line 112 px from the top, as designed;
            history then scrolls up into that space. */}
        <div
          ref={trackRef}
          className="flex flex-col gap-4 pt-14 pb-1"
          aria-live="polite"
        >
          {turns.map((turn, index) => (
            <Turn
              key={turn.id}
              turn={turn}
              first={index === 0}
              reveal={reveal}
              onToggleItem={onToggleItem}
            />
          ))}
        </div>
      </div>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -inset-x-5 -top-2 z-10 h-12 bg-linear-to-b from-25% from-card to-card/0 transition-opacity duration-400',
          scrolled ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}

interface TurnProps {
  turn: ChatTurn
  first: boolean
  reveal: ChatReveal
  onToggleItem: (item: BrowserOSImportItem) => void
}

function Turn({ turn, first, reveal, onToggleItem }: TurnProps) {
  const bubbles = turn.bubbles.filter((bubble) =>
    reveal.revealed.has(bubble.id),
  )
  const typing = reveal.typingTurnId === turn.id

  if (turn.from === 'you') {
    if (bubbles.length === 0) return null
    return (
      <div className="flex shrink-0 animate-fade-up justify-end">
        {bubbles.map((bubble) => (
          <div
            key={bubble.id}
            className="rounded-xl bg-muted px-4 py-[7.5px] text-[14px] text-foreground leading-[21px]"
          >
            {bubble.kind === 'text' ? bubble.text : null}
          </div>
        ))}
      </div>
    )
  }

  if (bubbles.length === 0 && !typing) return null
  // GoatBrowser speaks without bubbles: its app tile heads the turn (48 px on the
  // greeting, 32 px after) and the lines sit on the page. A reply above adds
  // 12 px, so a turn starts 28 px below the person's bubble.
  return (
    <div className={cn('flex shrink-0 items-start gap-4', !first && 'mt-3')}>
      <NeoMark
        tile
        className={cn(
          'origin-[50%_60%] transition-transform duration-400 ease-out motion-reduce:transition-none',
          first ? 'size-12' : 'size-8',
          typing && '-rotate-8',
        )}
      />
      {/* Later turns open with a 28 px Title line, so it centres on the
          32 px mark; the greeting's 38 px line tops out with the 48 px one. */}
      <div
        className={cn(
          'flex min-w-0 flex-col items-start gap-3',
          !first && 'pt-0.5',
        )}
      >
        {bubbles.map((bubble) => (
          <div
            key={bubble.id}
            className={cn(
              'max-w-full animate-fade-up motion-reduce:animate-none',
              // The greeting's subtitle hangs 8 px under it; the demo card
              // stands 21 px clear of the text above.
              bubble.kind === 'hero' && '-mb-1',
              bubble.kind === 'scene' && 'mt-[9px]',
            )}
          >
            <Bubble bubble={bubble} onToggleItem={onToggleItem} />
          </div>
        ))}
        {typing && (
          <output
            aria-label="GoatBrowser is typing"
            className={cn(
              'flex animate-fade-up items-center gap-1.5',
              bubbles.length > 0 ? 'h-6' : first ? 'h-12' : 'h-8',
            )}
          >
            {[0, 200, 400].map((delay) => (
              <i
                key={delay}
                style={{ animationDelay: `${delay}ms` }}
                className="size-1.5 animate-typing rounded-full bg-muted-foreground motion-reduce:animate-none"
              />
            ))}
          </output>
        )}
      </div>
    </div>
  )
}

/** The design's Body style: 14/21, the voice of every plain line. */
const BODY = 'm-0 text-[14px] text-foreground leading-[21px]'

interface BubbleProps {
  bubble: ChatBubble
  onToggleItem: (item: BrowserOSImportItem) => void
}

function Bubble({ bubble, onToggleItem }: BubbleProps) {
  switch (bubble.kind) {
    case 'hero':
      return (
        <h1 className="m-0 font-extrabold text-[32px] text-foreground leading-[38px] tracking-[-0.96px]">
          Hi, I’m GoatBrowser.
        </h1>
      )
    case 'scene':
      return <FlightScene live={bubble.live} />
    case 'text':
      return (
        <p
          className={cn(
            BODY,
            bubble.tone === 'display' &&
              'font-bold text-[20px] leading-7 tracking-[-0.3px]',
            bubble.tone === 'quiet' && 'text-muted-foreground',
          )}
        >
          {bubble.text}
        </p>
      )
    case 'chips':
      return <ImportChips bubble={bubble} onToggleItem={onToggleItem} />
    case 'keychain':
      return (
        <div className="flex flex-col gap-3">
          <p className={BODY}>
            Your Mac will ask for its password. Click{' '}
            <b className="font-semibold">Allow</b>.
          </p>
          {/* Half-size picture of the real prompt, so the sheet macOS shows
              next is recognisable rather than alarming. */}
          {/* zoom, unlike a transform, also halves the layout box. */}
          <MacKeychainPreview className="[zoom:0.5]" />
        </div>
      )
    case 'progress':
      return (
        <div
          role="status"
          className={cn(BODY, 'flex w-[380px] max-w-full flex-col gap-2')}
        >
          <span>{bubble.text}</span>
          <span className="h-1 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary transition-[width] duration-150 ease-linear"
              style={{ width: `${bubble.value * 100}%` }}
            />
          </span>
        </div>
      )
    case 'working':
      return (
        <p role="status" className={cn(BODY, 'flex items-center gap-2')}>
          <LoaderCircle
            aria-hidden
            className="size-4 text-primary motion-safe:animate-spin"
          />
          {bubble.text}
        </p>
      )
  }
}

interface ImportChipsProps {
  bubble: Extract<ChatBubble, { kind: 'chips' }>
  onToggleItem: (item: BrowserOSImportItem) => void
}

/**
 * The only form control in the chat. On and off chips keep the same 1 px
 * border box (transparent when on), so toggling never reflows a row.
 */
function ImportChips({ bubble, onToggleItem }: ImportChipsProps) {
  const groups = [
    bubble.chips.filter((chip) => !chip.optional),
    bubble.chips.filter((chip) => chip.optional),
  ].filter((group) => group.length > 0)
  return (
    <div className="flex w-[508px] max-w-full flex-col gap-[11px]">
      <p className={BODY}>I’ll bring these from {bubble.browser}:</p>
      <div className="flex flex-col gap-2">
        {groups.map((group) => (
          <div key={group[0].item} className="flex flex-wrap gap-2">
            {group.map((chip) => (
              <button
                key={chip.item}
                type="button"
                aria-pressed={chip.on}
                disabled={!bubble.editable}
                onClick={() => onToggleItem(chip.item)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border pr-[13px] pl-[11px] text-[13px] leading-5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                  chip.on
                    ? 'border-transparent bg-accent-tint text-accent-ink enabled:hover:bg-accent-tint-2'
                    : 'border-input bg-card text-foreground enabled:hover:bg-muted',
                )}
              >
                {chip.on ? (
                  <Check aria-hidden className="size-3.5" />
                ) : (
                  <Plus
                    aria-hidden
                    className="size-3.5 text-muted-foreground"
                  />
                )}
                {chip.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
