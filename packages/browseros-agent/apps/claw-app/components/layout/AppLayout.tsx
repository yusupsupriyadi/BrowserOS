/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ToastHost } from '@/modules/toast/ToastHost'
import { AppNav } from './AppNav'
import { PageTransition } from './PageTransition'

/**
 * The only application shell. Every route renders inside it: the sticky nav
 * row, one scrolling document, and the routed page with its enter transition.
 * The nav sits outside the transition, so it never re-mounts on navigation.
 */
export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <AppNav />
      <main className="flex min-w-0 flex-1 flex-col">
        <PageTransition />
      </main>
      <ToastHost />
    </div>
  )
}
