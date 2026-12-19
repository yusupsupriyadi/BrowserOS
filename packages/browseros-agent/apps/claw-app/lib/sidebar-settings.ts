/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Sidebar appearance settings, kept in the extension origin's localStorage.
 * Settings and the side panel are separate pages of that origin, so a change
 * made in Settings reaches an open side panel through the `storage` event;
 * changes in the same page go through a local event, since `storage` only
 * fires in the other pages.
 */

import { useSyncExternalStore } from 'react'

export const SIDEBAR_SHOW_SPACE_NAME_KEY = 'claw:sidebar:show-space-name'
const LOCAL_CHANGE = 'claw:sidebar-settings'

/**
 * localStorage for the sidebar settings; null in sandboxed frames,
 * dev:web builds without localStorage, and bun tests.
 */
function safeStorage(): Pick<
  Storage,
  'getItem' | 'setItem' | 'removeItem'
> | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** Whether the sidebar shows the space's name above its tabs. Default on. */
export function getSidebarShowSpaceName(): boolean {
  const stored = safeStorage()?.getItem(SIDEBAR_SHOW_SPACE_NAME_KEY)
  return stored !== 'false'
}

export function setSidebarShowSpaceName(show: boolean): void {
  safeStorage()?.setItem(SIDEBAR_SHOW_SPACE_NAME_KEY, String(show))
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_CHANGE))
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_SHOW_SPACE_NAME_KEY || event.key === null) {
      onChange()
    }
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(LOCAL_CHANGE, onChange)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(LOCAL_CHANGE, onChange)
  }
}

/** The setting, re-rendering when it changes in this page or another. */
export function useShowSpaceName(): boolean {
  return useSyncExternalStore(subscribe, getSidebarShowSpaceName, () => true)
}
