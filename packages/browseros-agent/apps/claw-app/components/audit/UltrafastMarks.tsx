/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cn } from '@/lib/utils'

/** "ultrafast" in its bold italic Signal Blue: the brand, used once per surface as a label. */
export function UltrafastWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'whitespace-nowrap font-bold text-accent-ink italic tracking-[-0.01em]',
        className,
      )}
    >
      ultrafast
    </span>
  )
}
