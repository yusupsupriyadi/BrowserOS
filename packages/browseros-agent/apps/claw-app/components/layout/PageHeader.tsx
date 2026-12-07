/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

export interface PageHeaderProps {
  title: ReactNode
  /** One short line (or a small block) under the title. */
  lede?: ReactNode
  /** A link back to the parent page, shown above the title. */
  back?: { to: string; label: string }
  /** A small row between the back link and the title, such as a status. */
  eyebrow?: ReactNode
  /** Controls aligned to the right of the title, usually one action link. */
  actions?: ReactNode
}

/**
 * The title block of a page (design text styles GoatBrowser/Title and Body):
 * a 20px bold title with a muted one-line lede, quiet enough that the page's
 * own content stays the focal point.
 */
export function PageHeader({
  title,
  lede,
  back,
  eyebrow,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-2">
      {back ? (
        <Link
          to={back.to}
          className="-ml-0.5 inline-flex w-fit items-center gap-1 rounded-sm text-[13px] text-muted-foreground leading-5 outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft aria-hidden className="size-3.5" />
          {back.label}
        </Link>
      ) : null}
      {eyebrow ? (
        <div className="flex flex-wrap items-center gap-2.5">{eyebrow}</div>
      ) : null}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-bold text-[20px] text-foreground leading-7 tracking-[-0.3px]">
            {title}
          </h1>
          {lede ? (
            <div className="text-[14px] text-muted-foreground leading-[21px]">
              {lede}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2 pt-1">{actions}</div>
        ) : null}
      </div>
    </header>
  )
}
