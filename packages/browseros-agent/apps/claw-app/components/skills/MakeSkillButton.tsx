/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { SessionSummary } from '@browseros/claw-api'
import { ArrowRight, BookmarkPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { FreeMakeSkillDialog } from '@/components/skills/FreeMakeSkillDialog'
import { cn } from '@/lib/utils'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import {
  canShowMakeSkill,
  type SkillCtaSurface,
} from '@/screens/skills/skills.helpers'

interface MakeSkillButtonProps {
  task: SessionSummary
  /** `row` on Home and History, `page` in the task page header. */
  surface: 'row' | 'page'
  /** Which list a row is in, for analytics; the task page header is always `task_page`. */
  place?: 'home' | 'history'
  /** Rows other than the newest show the button only on hover or focus, from `sm` up. */
  revealOnHover?: boolean
  className?: string
}

/**
 * "Make it a skill" for one finished task. The agent that did the task saves the skill itself,
 * so a click opens a dialog with the line to paste into its chat. A task that already has a
 * skill shows "Open skill" instead and goes to that skill's page.
 */
export function MakeSkillButton({
  task,
  surface,
  place = 'history',
  revealOnHover = false,
  className,
}: MakeSkillButtonProps) {
  const ctaSurface: SkillCtaSurface = surface === 'page' ? 'task_page' : place
  const navigate = useNavigate()
  const available = canShowMakeSkill(task)
  const skillName = task.skillName
  const [dialogOpen, setDialogOpen] = useState(false)
  const offered = available && !skillName
  // Counting an impression is a side effect of the button appearing; no handler runs then.
  useEffect(() => {
    if (offered) countCtaShown(ctaSurface)
  }, [offered, ctaSurface])
  if (!available) return null

  const handleClick = (event: React.MouseEvent) => {
    // Rows sit inside a link to the task page; the button must not follow it.
    event.preventDefault()
    event.stopPropagation()
    if (skillName) {
      navigate(`/skills/${encodeURIComponent(skillName)}`)
      return
    }
    track(AnalyticsEvent.SkillFromTaskClicked, {
      surface: ctaSurface,
      plan: 'free',
    })
    track(AnalyticsEvent.FreeMakeSkillDialogShown, { surface: ctaSurface })
    setDialogOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent text-accent-ink transition-colors focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 active:translate-y-px',
          // On a row it is a quiet card-coloured chip that only lifts off the
          // row's hover fill; on the task page it is the page's one tinted action.
          // The page button is the design's Secondary button, which carries
          // no icon; the row chip keeps its icon so it reads at 13px.
          surface === 'page'
            ? 'h-9 bg-secondary px-2.5 font-medium text-[14px] text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] [&_svg]:hidden'
            : 'h-8 bg-card px-3 text-[13px] hover:bg-accent-tint [&_svg]:size-3.5',
          revealOnHover &&
            !skillName &&
            'sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100',
          className,
        )}
      >
        {skillName ? (
          <>
            <ArrowRight aria-hidden />
            Open skill
          </>
        ) : (
          <>
            <BookmarkPlus aria-hidden />
            Make it a skill
          </>
        )}
      </button>
      {skillName ? null : (
        <FreeMakeSkillDialog
          task={task}
          surface={ctaSurface}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
        />
      )}
    </>
  )
}

/** Surfaces whose button has been counted as shown in this app load: one impression each. */
const countedSurfaces = new Set<SkillCtaSurface>()

function countCtaShown(surface: SkillCtaSurface) {
  if (countedSurfaces.has(surface)) return
  countedSurfaces.add(surface)
  track(AnalyticsEvent.SkillFromTaskCtaShown, { surface, plan: 'free' })
}
