/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ReactNode } from 'react'

/**
 * A section title inside a page (design text style GoatBrowser/Body strong),
 * with an optional action link at the right end of the same line.
 */
export function SectionHeading({
  id,
  title,
  children,
}: {
  /** Referenced by the section's aria-labelledby. */
  id: string
  title: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2
        id={id}
        className="font-semibold text-[14px] text-foreground leading-[21px]"
      >
        {title}
      </h2>
      {children}
    </div>
  )
}
