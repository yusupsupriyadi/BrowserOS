import type { LiveSessionState, SessionStatus } from '@browseros/claw-api'

/** Shared status labels and colors for cockpit and audit surfaces. */

export type RunStatus =
  | 'running'
  | 'live'
  | 'needs-ok'
  | 'needs-human'
  | 'blocked'
  | 'stopped'
  | 'done'
  | 'asleep'
  | 'idle'
  | 'stuck'

export interface StatusMeta {
  label: string
  textClass: string
  bgClass: string
  pulse: boolean
}

export const STATUS_META: Record<RunStatus, StatusMeta> = {
  running: {
    label: 'Running',
    textClass: 'text-green',
    bgClass: 'bg-green-tint',
    pulse: true,
  },
  live: {
    label: 'Live',
    textClass: 'text-green',
    bgClass: 'bg-green-tint',
    pulse: true,
  },
  'needs-ok': {
    label: 'Needs OK',
    textClass: 'text-amber',
    bgClass: 'bg-amber-tint',
    pulse: false,
  },
  'needs-human': {
    label: 'Your turn',
    textClass: 'text-amber',
    bgClass: 'bg-amber-tint',
    pulse: false,
  },
  blocked: {
    label: 'Blocked',
    textClass: 'text-red',
    bgClass: 'bg-red-tint',
    pulse: false,
  },
  stopped: {
    label: 'Stopped',
    textClass: 'text-ink-3',
    bgClass: 'bg-bg-sunken',
    pulse: false,
  },
  done: {
    label: 'Completed',
    textClass: 'text-green',
    bgClass: 'bg-green-tint',
    pulse: false,
  },
  asleep: {
    label: 'Asleep',
    textClass: 'text-ink-3',
    bgClass: 'bg-bg-sunken',
    pulse: false,
  },
  idle: {
    label: 'Idle',
    textClass: 'text-ink-3',
    bgClass: 'bg-bg-sunken',
    pulse: false,
  },
  stuck: {
    label: 'Stuck',
    textClass: 'text-amber',
    bgClass: 'bg-amber-tint',
    pulse: false,
  },
}

export function isActiveStatus(status: RunStatus): boolean {
  return (
    status === 'running' ||
    status === 'live' ||
    status === 'needs-ok' ||
    status === 'needs-human'
  )
}

export function isEndedStatus(status: RunStatus): boolean {
  return status === 'done' || status === 'stopped'
}

/** The status families a recorded task can show, each with one colour and icon. */
export type SessionStatusTone =
  | 'done'
  | 'running'
  | 'waiting'
  | 'failed'
  | 'idle'
  | 'stopped'

export interface SessionStatusBadge {
  label: string
  tone: SessionStatusTone
}

/** How a recorded task's status reads to a person, with its tone. */
const SESSION_STATUS_BADGE: Record<SessionStatus, SessionStatusBadge> = {
  live: { label: 'Working', tone: 'running' },
  done: { label: 'Done', tone: 'done' },
  failed: { label: 'Didn’t finish', tone: 'failed' },
  cancelled: { label: 'Stopped', tone: 'stopped' },
}

const IDLE_SESSION_BADGE: SessionStatusBadge = {
  label: 'Idle',
  tone: 'idle',
}

const WAITING_SESSION_BADGE: SessionStatusBadge = {
  label: 'Waiting for you',
  tone: 'waiting',
}

/**
 * The live snapshot carries pending help even when tool activity has gone idle.
 * Recorded terminal outcomes win over a stale live snapshot after a session ends.
 */
export function sessionStatusBadge(
  status: SessionStatus,
  liveState: LiveSessionState | undefined,
): SessionStatusBadge {
  if (status !== 'live') return SESSION_STATUS_BADGE[status]
  if (liveState?.helpRequest) return WAITING_SESSION_BADGE
  return liveState?.state === 'idle'
    ? IDLE_SESSION_BADGE
    : SESSION_STATUS_BADGE.live
}
