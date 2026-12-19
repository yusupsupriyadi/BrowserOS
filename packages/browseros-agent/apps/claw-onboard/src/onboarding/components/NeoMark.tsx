/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  GOAT_MARK_FULL_EYE,
  GOAT_MARK_FULL_PATH,
  GOAT_MARK_SIMPLE_EYE,
  GOAT_MARK_SIMPLE_PATH,
  GOAT_TILE_GRADIENT,
  GOAT_TILE_RADIUS,
} from '@browseros/shared/constants/goat-mark'
import { useId } from 'react'
import { cn } from '@/lib/utils'

/*
 * The GoatBrowser mark, inline SVG rather than a file: the Chromium WebUI
 * build (scripts/verify-chromium-build.ts) allows no new resources or data:
 * URLs. The paths are shared with claw-app and the browser icon renderer.
 */

export interface NeoMarkProps {
  className?: string
  /** `full` from 32 px up, `simple` below it. */
  detail?: 'full' | 'simple'
  /**
   * The app tile: purple gradient, black head, white eye, with its own
   * rounded corners. Without it the bare head is drawn in `primary`.
   */
  tile?: boolean
}

export function NeoMark({ className, detail = 'full', tile }: NeoMarkProps) {
  // SVG ids are document-global and the chat can show several tiles.
  const id = useId().replace(/[^\w-]/g, '')
  const body = detail === 'full' ? GOAT_MARK_FULL_PATH : GOAT_MARK_SIMPLE_PATH
  const eye = detail === 'full' ? GOAT_MARK_FULL_EYE : GOAT_MARK_SIMPLE_EYE
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 64 64"
      className={cn('shrink-0 select-none', !tile && 'text-primary', className)}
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
