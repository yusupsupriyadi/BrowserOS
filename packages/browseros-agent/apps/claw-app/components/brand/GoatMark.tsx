/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cn } from '@/lib/utils'
import {
  GOAT_MARK_FULL_PATH,
  GOAT_MARK_OFFSET,
  GOAT_MARK_SIMPLE_BELOW,
  GOAT_MARK_SIMPLE_PATH,
} from './goat-mark-paths'

/**
 * The mark in the current text colour, so it follows the theme (moss on the
 * light page, light moss on the dark one). Below 32px the "Sederhana" drawing
 * is used: its orbit cut and gap are wider, so they survive small sizes.
 */
export function GoatMark({
  size,
  className,
  title,
}: {
  /** Rendered size in px; picks the drawing. */
  size: number
  className?: string
  /** An accessible name when the mark stands alone; decorative otherwise. */
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn('shrink-0', className)}
    >
      <path
        transform={GOAT_MARK_OFFSET}
        d={
          size < GOAT_MARK_SIMPLE_BELOW
            ? GOAT_MARK_SIMPLE_PATH
            : GOAT_MARK_FULL_PATH
        }
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  )
}
