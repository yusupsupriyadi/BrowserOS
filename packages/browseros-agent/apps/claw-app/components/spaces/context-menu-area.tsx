/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  createContext,
  type MouseEvent,
  type RefObject,
  useCallback,
  useContext,
  useRef,
} from 'react'

/** Opens a menu with its corner at a point in the viewport. */
export type OpenMenuAt = (point: { x: number; y: number }) => void

const MenuSlot = createContext<RefObject<OpenMenuAt | null> | null>(null)

/**
 * Right-click menus in the sidebar. An area (a row, or the whole list) owns a
 * slot; the "…" menu rendered inside it registers there, so a right-click
 * anywhere in the area opens that same menu at the pointer and both ways in
 * offer the same items. Areas nest: a row that opens its menu marks the event
 * handled, and the area around it (the space menu) leaves it alone. An area
 * whose slot is empty, such as a row without a menu, lets the event through,
 * and the browser's own menu shows when no area claims it.
 */
export function useContextMenuArea() {
  const slot = useRef<OpenMenuAt | null>(null)
  const onContextMenu = useCallback((event: MouseEvent<HTMLElement>) => {
    const open = slot.current
    if (!open || event.defaultPrevented) return
    // Text fields keep the browser's cut, copy and paste menu.
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, [contenteditable="true"]')) return
    event.preventDefault()
    // The keyboard's menu key reports no pointer, so open under the area.
    if (event.clientX === 0 && event.clientY === 0) {
      const box = event.currentTarget.getBoundingClientRect()
      open({ x: box.left + 8, y: box.top + Math.min(box.height, 36) })
    } else {
      open({ x: event.clientX, y: event.clientY })
    }
  }, [])
  return { slot, onContextMenu }
}

export const MenuSlotProvider = MenuSlot.Provider

/** The slot of the nearest area around a menu, if any. */
export function useMenuSlot() {
  return useContext(MenuSlot)
}
