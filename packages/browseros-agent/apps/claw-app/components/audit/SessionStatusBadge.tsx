/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { SessionStatus } from '@browseros/claw-api'
import {
  CircleCheck,
  CircleMinus,
  CirclePause,
  CircleX,
  Hand,
  LoaderCircle,
  type LucideIcon,
} from 'lucide-react'
import { type SessionStatusTone, sessionStatusBadge } from '@/lib/status'
import { cn } from '@/lib/utils'
import { useLiveSessionState } from '@/modules/api/audit.hooks'

type StatusSize = 'sm' | 'md'

/**
 * One tone per status family (design page 07, "Minimal / Status"): the word
 * carries the meaning and the icon repeats it, so the status never relies on
 * colour alone. Each ink clears AA on the page in both themes.
 */
const TONE: Record<SessionStatusTone, { icon: LucideIcon; text: string }> = {
  done: { icon: CircleCheck, text: 'text-green-ink' },
  running: { icon: LoaderCircle, text: 'text-accent-ink' },
  waiting: { icon: Hand, text: 'text-amber-ink' },
  failed: { icon: CircleX, text: 'text-red-ink' },
  idle: { icon: CirclePause, text: 'text-muted-foreground' },
  stopped: { icon: CircleMinus, text: 'text-muted-foreground' },
}

const SIZE: Record<StatusSize, { text: string; icon: string }> = {
  sm: { text: 'text-[13px] leading-5', icon: 'size-3.5' },
  md: { text: 'text-[14px] leading-5', icon: 'size-4' },
}

/** A task's status in plain words, with an icon that says the same thing. */
export function SessionStatusBadge({
  status,
  sessionId,
  size = 'sm',
  className,
}: {
  status: SessionStatus
  /** The task's session, so a live one that has gone quiet reads Idle rather than Working. */
  sessionId?: string
  size?: StatusSize
  className?: string
}) {
  const liveState = useLiveSessionState(
    status === 'live' ? sessionId : undefined,
  )
  const meta = sessionStatusBadge(status, liveState)
  const tone = TONE[meta.tone]
  const Icon = tone.icon
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap',
        tone.text,
        SIZE[size].text,
        className,
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          SIZE[size].icon,
          meta.tone === 'running' && 'animate-spin',
        )}
        strokeWidth={2}
      />
      {meta.label}
    </span>
  )
}
