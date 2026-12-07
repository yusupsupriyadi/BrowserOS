/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export interface NavItem {
  name: string
  to: string
}

/**
 * The tabs of the top nav row, in the order people use them. "Agents" is the
 * short tab name for the Connected agents page.
 */
export const primaryNavItems: NavItem[] = [
  { name: 'Home', to: '/' },
  { name: 'Skills', to: '/skills' },
  { name: 'Agents', to: '/mcp' },
  { name: 'History', to: '/audit' },
]

/** The icon button at the right end of the nav row. */
export const settingsNavItem: NavItem = { name: 'Settings', to: '/settings' }

export function isNavItemActive(to: string, pathname: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}
