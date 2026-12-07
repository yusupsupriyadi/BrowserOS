/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ReactNode } from 'react'
import { useCopyText } from '@/components/copy/copy.hooks'
import { HarnessIcon } from '@/components/harness/HarnessIcon'
import type { Harness } from '@/components/harness/harness.types'
import {
  CopiedLine,
  CopyCueContent,
  SkillPhrase,
} from '@/components/skills/SkillPhrase'
import { cn } from '@/lib/utils'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import { skillCommand } from '@/screens/skills/skills.helpers'

/** Each agent chip after the first waves this much later, so the wave runs along the row. */
const CHIP_STAGGER_MS = 60

/**
 * The skill page's one big action: copy the phrase, then paste it into an agent. The whole phrase
 * box is the button, and after a copy the line under it says what to do next.
 */
export function UseSkill({
  name,
  agents,
  children,
}: {
  name: string
  agents: readonly Harness[]
  /** A quiet note under the paste line. */
  children?: ReactNode
}) {
  const { copied, copy } = useCopyText()
  const phrase = skillCommand(name)
  return (
    <section>
      <button
        type="button"
        aria-label={`Copy ${phrase}`}
        onClick={async () => {
          if (await copy(phrase)) {
            track(AnalyticsEvent.SkillCopied, { surface: 'page' })
          }
        }}
        className={cn(
          'group/use flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg py-2.5 pr-3 pl-4 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring',
          copied ? 'bg-accent-tint ring-1 ring-primary/40' : 'bg-muted',
        )}
      >
        <SkillPhrase name={name} className="flex-1 text-[13px] leading-5" />
        <span
          aria-hidden
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 font-medium text-[14px] text-primary-foreground transition-colors group-hover/use:bg-accent-ink',
            copied && 'animate-copy-pop',
          )}
        >
          <CopyCueContent copied={copied} icon={false} />
        </span>
      </button>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] leading-5">
        <CopiedLine
          copied={copied}
          before="Then paste it into any of your agents"
          after="Copied. Now paste it into your agent and send"
        />
        {agents.length ? (
          <ul aria-label="Your agents" className="flex flex-wrap gap-1.5">
            {agents.map((agent, index) => (
              <li
                key={agent}
                style={
                  copied
                    ? { animationDelay: `${index * CHIP_STAGGER_MS}ms` }
                    : undefined
                }
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded-md bg-muted pr-2.5 pl-2 text-[13px] transition-colors duration-300',
                  copied
                    ? 'animate-copy-wave bg-accent-tint text-foreground'
                    : 'text-ink-2',
                )}
              >
                <HarnessIcon harness={agent} className="size-[15px]" />
                {agent}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {children ? (
        <div className="mt-4 border-border border-t pt-3.5">{children}</div>
      ) : null}
    </section>
  )
}
