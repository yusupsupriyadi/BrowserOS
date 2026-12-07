import type { SessionSummary } from '@browseros/claw-api'
import { UserRound } from 'lucide-react'
import { useLocation } from 'react-router'
import { SessionStatusBadge } from '@/components/audit/SessionStatusBadge'
import { HarnessIcon } from '@/components/harness/HarnessIcon'
import { agentIdentity } from '@/components/harness/harness.types'
import { PageHeader } from '@/components/layout/PageHeader'
import { ButtonLink } from '@/components/motion/button/base'
import { MakeSkillButton } from '@/components/skills/MakeSkillButton'
import { taskDayAndTime, tookLabel } from '@/screens/audit/audit.helpers'

interface TaskPageHeaderProps {
  session: SessionSummary
  /** The last web page the task was on, if any. */
  lastPageUrl?: string
}

/**
 * The task page's opening (design page 07, "Task detail"): the way back, one
 * meta line with the status in words, the agent, when and how long, then the
 * task as the title with its two actions, and its summary when there is one.
 */
export function TaskPageHeader({ session, lastPageUrl }: TaskPageHeaderProps) {
  const location = useLocation()
  // Router state carries where the person came from; a direct link goes to History.
  const from =
    typeof location.state === 'object' &&
    location.state !== null &&
    'from' in location.state &&
    typeof location.state.from === 'string'
      ? location.state.from
      : '/audit'
  const back =
    from === '/' ? { to: '/', label: 'Home' } : { to: from, label: 'History' }
  const agent = agentIdentity(session.harness, session.label || session.slug)
  return (
    <PageHeader
      back={back}
      eyebrow={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <SessionStatusBadge
            status={session.status}
            sessionId={session.sessionId}
          />
          <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[13px] text-muted-foreground leading-5">
            <span aria-hidden className="grid size-[13px] place-items-center">
              {agent.harness ? (
                <HarnessIcon harness={agent.harness} className="size-[13px]" />
              ) : (
                <span
                  className="size-2 rounded-full"
                  style={{ background: session.color ?? 'currentColor' }}
                />
              )}
            </span>
            <span>
              {agent.name} · {taskDayAndTime(session.startedAt, Date.now())} ·{' '}
              {tookLabel(session.durationMs)}
            </span>
            {session.browserProfile ? (
              <span className="inline-flex items-center gap-1">
                <span aria-hidden>·</span>
                <UserRound aria-hidden className="size-3.5" />
                In your {session.browserProfile.name} profile
              </span>
            ) : null}
          </span>
        </span>
      }
      title={session.name}
      lede={session.taskSummary || undefined}
      actions={
        <>
          <MakeSkillButton task={session} surface="page" />
          {lastPageUrl ? (
            <ButtonLink
              href={lastPageUrl}
              target="_blank"
              rel="noreferrer"
              variant="outline"
            >
              Open the last page
              <span className="sr-only"> (opens in a new tab)</span>
            </ButtonLink>
          ) : null}
        </>
      }
    />
  )
}
