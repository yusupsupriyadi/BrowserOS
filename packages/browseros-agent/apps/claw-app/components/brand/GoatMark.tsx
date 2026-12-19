/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  GOAT_MARK_FULL_EYE,
  GOAT_MARK_FULL_PATH,
  GOAT_MARK_SIMPLE_BELOW,
  GOAT_MARK_SIMPLE_EYE,
  GOAT_MARK_SIMPLE_PATH,
  GOAT_TILE_GRADIENT,
  GOAT_TILE_RADIUS,
} from '@browseros/shared/constants/goat-mark'
import { useId } from 'react'
import { cn } from '@/lib/utils'

/**
 * The GoatBrowser mark in one of its two forms. By default it is the
 * silhouette alone in the current text colour, so it follows the theme; the
 * eye is a hole that shows whatever sits behind it. With `tile` it is the app
 * icon: the purple gradient tile, a black head and a white eye. Below 32 px
 * both forms switch to the simple drawing, whose features survive small sizes.
 */
export function GoatMark({
  size,
  tile,
  className,
  title,
}: {
  /** Rendered size in px; picks the drawing. */
  size: number
  /** Draw the app tile behind the mark instead of a bare silhouette. */
  tile?: boolean
  className?: string
  /** An accessible name when the mark stands alone; decorative otherwise. */
  title?: string
}) {
  // Gradient and clip ids must be unique per page: several tiles can render
  // at once (sidebar, onboarding demo) and SVG ids are document-global.
  const id = useId().replace(/[^\w-]/g, '')
  const simple = size < GOAT_MARK_SIMPLE_BELOW
  const body = simple ? GOAT_MARK_SIMPLE_PATH : GOAT_MARK_FULL_PATH
  const eye = simple ? GOAT_MARK_SIMPLE_EYE : GOAT_MARK_FULL_EYE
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
      {tile ? (
        <>
          <defs>
            <linearGradient id={`${id}g`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={GOAT_TILE_GRADIENT.bottom} />
              <stop offset="1" stopColor={GOAT_TILE_GRADIENT.top} />
            </linearGradient>
            <clipPath id={`${id}c`}>
              <rect width="64" height="64" rx={GOAT_TILE_RADIUS} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}c)`}>
            <rect width="64" height="64" fill={`url(#${id}g)`} />
            <path d={body} fill="#000" fillRule="evenodd" />
            <path d={eye} fill="#fff" />
          </g>
        </>
      ) : (
        <path d={body} fill="currentColor" fillRule="evenodd" />
      )}
    </svg>
  )
}
