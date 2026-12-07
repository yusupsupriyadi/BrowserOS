/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { PAGE_MAX_WIDTH, PAGE_WIDE_MAX_WIDTH } from './layout.constants'

export interface PageProps {
  children: ReactNode
  className?: string
  /** `wide` is the task detail column; every other page uses the default. */
  width?: 'default' | 'wide'
}

/**
 * The frame every screen renders into: one centred column, one set of gutters
 * and one vertical rhythm, so moving between pages never shifts the content
 * edge. Screens never set their own outer width or padding.
 */
export function Page({ children, className, width = 'default' }: PageProps) {
  return (
    <div
      data-page
      // The column width plus the 24px desktop gutters on both sides (3rem),
      // so the content itself is exactly the designed width.
      style={{
        maxWidth: `calc(${width === 'wide' ? PAGE_WIDE_MAX_WIDTH : PAGE_MAX_WIDTH}px + 3rem)`,
      }}
      className={cn(
        'mx-auto flex w-full flex-col gap-8 px-4 pt-6 pb-[120px] md:px-6 md:pt-10',
        className,
      )}
    >
      {children}
    </div>
  )
}
