/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CircleCheck, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { usePrefersReducedMotion } from '../use-chat-reveal'

/** Same rows and prices as the cockpit demo: one chore, told twice. */
const FLIGHTS = [
  ['6:00 am', '1 stop', '$189'],
  ['6:40 am', '1 stop', '$171'],
  ['7:05 am', 'Nonstop', '$142'],
  ['9:20 am', 'Nonstop', '$198'],
  ['1:15 pm', '1 stop', '$164'],
] as const
const CHEAPEST_ROW = 2

/** The cockpit's Try one pill and the demo type the same words. */
const HI_PROMPT =
  'Use GoatBrowser, find me the cheapest one-way flight to NYC next Friday on Google Flights.'

const LOOP_MS = 9900
const ROW_STEP_MS = 700

export interface SceneFrame {
  asked: boolean
  status: 'idle' | 'working' | 'done'
  seconds: number
  rows: boolean
  /** Row the focus ring sits on, or -1 when hidden. */
  ring: number
  tagged: boolean
  checked: number
}

const FINAL_FRAME: SceneFrame = {
  asked: true,
  status: 'done',
  seconds: 6,
  rows: true,
  ring: -1,
  tagged: true,
  checked: 5,
}

/** One ~10 s loop: Claude Code asks, GoatBrowser checks five flights, tags $142. */
export function flightSceneFrameAt(t: number): SceneFrame {
  const rowIndex = Math.floor((t - 2500) / ROW_STEP_MS)
  return {
    asked: t >= 700,
    status: t >= 6900 ? 'done' : t >= 1500 ? 'working' : 'idle',
    // Stops counting when the answer lands, like the cockpit demo.
    seconds: t >= 1500 ? 1 + Math.floor((Math.min(t, 6899) - 1500) / 1000) : 0,
    rows: t >= 1900,
    ring:
      t >= 6900
        ? -1
        : t >= 6000
          ? CHEAPEST_ROW
          : t >= 2500
            ? Math.min(rowIndex, 4)
            : -1,
    tagged: t >= 6000,
    checked: t >= 2500 ? Math.min(rowIndex + 1, 5) : 0,
  }
}

/** Loop time quantised to 100 ms, so the scene re-renders ~10× a second. */
function useLoopTime(enabled: boolean): number {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      setT(Math.floor(((now - start) % LOOP_MS) / 100) * 100)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [enabled])
  return t
}

export interface FlightSceneProps {
  /** Plays while Hi is the live step; history shows the finished frame. */
  live: boolean
}

/** The Hi bubble's picture of the product: an AI app asks, GoatBrowser does it. */
export function FlightScene({ live }: FlightSceneProps) {
  const reducedMotion = usePrefersReducedMotion()
  const playing = live && !reducedMotion
  const t = useLoopTime(playing)
  const frame = playing ? flightSceneFrameAt(t) : FINAL_FRAME
  const fade = 'transition-opacity duration-400 ease-out'

  // Geometry follows the design's "Demo" frame (536x292): Claude Code's panel
  // on the left, the Flights page on the right, both flat on the muted card.
  return (
    <div
      role="img"
      aria-label="Claude Code asks GoatBrowser for the cheapest one-way flight to NYC next Friday; GoatBrowser checks five results on Google Flights and tags $142."
      className="relative h-[292px] w-[536px] max-w-full overflow-hidden rounded-xl bg-muted text-[13px] text-foreground leading-5"
    >
      <div className="absolute top-5 left-[248px] flex h-[252px] w-[272px] flex-col rounded-lg bg-card px-3">
        <div className="mt-2 flex h-5 shrink-0 items-center gap-1.5">
          <i className="size-3 shrink-0 rounded-full bg-border-strong" />
          <span className="flex-1">Flights</span>
          <span className="flex h-5 w-14 items-center justify-center rounded-[4px] bg-accent-tint text-accent-ink">
            claude
          </span>
        </div>
        <div className="mt-2 flex h-6 shrink-0 items-center gap-1.5 rounded-md bg-muted pl-2 text-muted-foreground">
          <Lock aria-hidden className="size-3" />
          google.com/travel/flights
        </div>
        <div
          className={cn(
            'mt-3 flex h-5 shrink-0 items-center justify-between',
            fade,
            frame.rows ? 'opacity-100' : 'opacity-0',
          )}
        >
          <span>To New York · Fri</span>
          <span className="text-muted-foreground">
            Checked {frame.checked}/5
          </span>
        </div>
        <div className="relative mt-[3px]">
          {FLIGHTS.map(([time, stops, price], index) => (
            <div
              key={time}
              className={cn(
                'flex h-[30px] items-center',
                fade,
                frame.rows ? 'opacity-100' : 'opacity-0',
              )}
            >
              <span className="w-[58px] shrink-0">{time}</span>
              <span className="w-[58px] shrink-0 text-muted-foreground">
                {stops}
              </span>
              <span className="flex-1">
                {index === CHEAPEST_ROW && (
                  <span
                    className={cn(
                      'flex h-5 w-16 items-center justify-center rounded-[4px] bg-accent-tint text-accent-ink',
                      fade,
                      frame.tagged ? 'opacity-100' : 'opacity-0',
                    )}
                  >
                    Cheapest
                  </span>
                )}
              </span>
              <span className="w-12 shrink-0 text-right">{price}</span>
            </div>
          ))}
          <div
            aria-hidden
            style={{ top: 1 + Math.max(frame.ring, 0) * 30 }}
            className={cn(
              'pointer-events-none absolute -left-1.5 h-7 w-[260px] rounded-md border-[1.5px] border-primary shadow-[0_0_0_3px_rgb(63_107_58/0.12)] transition-[top,opacity] duration-400 ease-out',
              frame.ring >= 0 ? 'opacity-100' : 'opacity-0',
            )}
          />
        </div>
      </div>

      {/* Claude Code asks; GoatBrowser does it. The design draws the
          terminal as a plain panel, without window dots or a mono face. */}
      <div className="absolute top-11 left-5 flex h-[216px] w-[216px] flex-col rounded-lg border border-border bg-card px-[11px] pt-[9px]">
        <span>Claude Code</span>
        <div
          className={cn(
            'mt-1.5 rounded-md bg-muted px-2.5 pt-2 pb-1 transition-[opacity,transform] duration-500 ease-out',
            frame.asked ? 'opacity-100' : 'translate-y-1.5 opacity-0',
          )}
        >
          {HI_PROMPT}
        </div>
        {/* "Working in GoatBrowser" stays above the answer once it lands. */}
        <div
          className={cn(
            'mt-3 flex items-center gap-1.5 text-muted-foreground',
            fade,
            frame.status === 'idle' ? 'opacity-0' : 'opacity-100',
          )}
        >
          <i
            className={cn(
              'size-1.5 shrink-0 rounded-full bg-amber',
              frame.status === 'working' && 'animate-pulse-dot',
            )}
          />
          Working in GoatBrowser · {frame.seconds}s
        </div>
        <div
          className={cn(
            'mt-1.5 flex items-start gap-1.5',
            fade,
            frame.status === 'done' ? 'opacity-100' : 'opacity-0',
          )}
        >
          <CircleCheck
            aria-hidden
            className="mt-0.5 size-3.5 shrink-0 text-green-ink"
          />
          Cheapest is $142, nonstop, Fri 7:05 am.
        </div>
      </div>
    </div>
  )
}
