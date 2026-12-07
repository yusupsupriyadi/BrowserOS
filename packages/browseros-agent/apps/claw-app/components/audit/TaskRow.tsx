/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { NavLink, useLocation } from 'react-router'
import { HarnessIcon } from '@/components/harness/HarnessIcon'
import { agentIdentity } from '@/components/harness/harness.types'
import { MakeSkillButton } from '@/components/skills/MakeSkillButton'
import type { TaskSummary } from '@/modules/api/audit.hooks'
import { taskTime, taskWhen, tookLabel } from '@/screens/audit/audit.helpers'
import { SessionStatusBadge } from './SessionStatusBadge'

interface TaskRowProps {
  task: TaskSummary
  now: number
  /** Under a day heading the day is already said, so show only the time. */
  timeOnly?: boolean
  /**
   * Whether "Make it a skill" shows all the time. Only the newest finished task in a list does;
   * the rest show it on hover and focus.
   */
  skillAlways?: boolean
  /** Which list the row is in, for analytics on "Make it a skill". */
  skillPlace?: 'home' | 'history'
}

/**
 * One finished or running task as a plain row (design page 08, "Tugas"): the agent's mark, the
 * task name, then agent, time and duration in one muted line, with the status in words at the
 * end. The whole row links to the task page through the title's stretched link, so the skill
 * button beside the status can be a real button rather than one nested inside a link.
 */
export function TaskRow({
  task,
  now,
  timeOnly = false,
  skillAlways = false,
  skillPlace = 'history',
}: TaskRowProps) {
  const location = useLocation()
  const agent = agentIdentity(task.harness, task.label || task.slug)
  const when = timeOnly
    ? taskTime(task.startedAt)
    : taskWhen(task.startedAt, now)

  return (
    <div
      data-task-row={task.sessionId}
      // The row bleeds 12px past the column on both sides so its hover fill
      // frames the text instead of touching it; the column edge stays put.
      className="group relative -mx-3 grid min-h-14 grid-cols-[13px_minmax(0,1fr)] items-center gap-x-[11px] gap-y-1.5 rounded-md px-3 py-2 transition-colors hover:bg-muted has-[a:focus-visible]:bg-muted has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring sm:grid-cols-[13px_minmax(0,1fr)_auto]"
    >
      <span aria-hidden className="grid size-[13px] place-items-center">
        {agent.harness ? (
          <HarnessIcon harness={agent.harness} className="size-[13px]" />
        ) : (
          <span
            className="size-2 rounded-full"
            style={{ background: task.color ?? 'currentColor' }}
          />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <NavLink
          to={`/audit/${encodeURIComponent(task.sessionId)}`}
          state={{ from: location.pathname }}
          className="truncate text-[14px] text-foreground leading-[21px] after:absolute after:inset-0 focus-visible:outline-none"
        >
          {task.name}
          {task.site ? <span className="sr-only">, on {task.site}</span> : null}
        </NavLink>
        <span className="truncate text-[13px] text-muted-foreground leading-5">
          {agent.name} · {when} · {tookLabel(task.durationMs)}
        </span>
      </span>
      <span className="relative col-start-2 flex items-center justify-between gap-3 sm:col-start-auto sm:justify-end">
        <MakeSkillButton
          task={task}
          surface="row"
          place={skillPlace}
          revealOnHover={!skillAlways}
        />
        <SessionStatusBadge status={task.status} sessionId={task.sessionId} />
      </span>
    </div>
  )
}
