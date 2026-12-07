/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * What a list says when it has nothing to show (design page 08, "Keadaan"):
 * a small tinted icon, one bold line, one muted line that names the cause, and
 * at most one action. No card around it; it sits in the page like a row.
 */
export function StateNote({
  icon,
  title,
  hint,
  action,
  tone = 'neutral',
  className,
}: {
  icon: ReactNode
  title: ReactNode
  hint: ReactNode
  action?: ReactNode
  tone?: 'neutral' | 'error'
  className?: string
}) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={cn('flex flex-wrap items-start gap-x-4 gap-y-3', className)}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-4',
          tone === 'error'
            ? 'bg-red-tint text-red-ink'
            : 'bg-accent-tint text-accent-ink',
        )}
      >
        {icon}
      </span>
      <span className="flex min-w-[200px] flex-1 flex-col">
        <span className="font-semibold text-[14px] text-foreground leading-[21px]">
          {title}
        </span>
        <span className="max-w-[500px] text-[13px] text-muted-foreground leading-5">
          {hint}
        </span>
      </span>
      {action ? <span className="shrink-0">{action}</span> : null}
    </div>
  )
}
