/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import {
  getSidebarShowSpaceName,
  SIDEBAR_SHOW_SPACE_NAME_KEY,
  setSidebarShowSpaceName,
} from './sidebar-settings'

// Skip tests in bun environment where localStorage is not available
const browserOnly =
  typeof localStorage === 'undefined' ? describe.skip : describe

browserOnly('sidebar-settings', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
  })

  afterEach(() => {
    if (typeof localStorage !== 'undefined') localStorage.clear()
  })

  it('defaults to true when not set', () => {
    const result = getSidebarShowSpaceName()
    expect(result).toBe(true)
  })

  it('stores and retrieves false value', () => {
    setSidebarShowSpaceName(false)
    expect(getSidebarShowSpaceName()).toBe(false)
  })

  it('stores and retrieves true value', () => {
    setSidebarShowSpaceName(true)
    expect(getSidebarShowSpaceName()).toBe(true)
  })

  it('persists value across calls', () => {
    setSidebarShowSpaceName(false)
    expect(getSidebarShowSpaceName()).toBe(false)
    setSidebarShowSpaceName(true)
    expect(getSidebarShowSpaceName()).toBe(true)
  })

  it('uses the correct storage key', () => {
    setSidebarShowSpaceName(false)
    expect(localStorage.getItem(SIDEBAR_SHOW_SPACE_NAME_KEY)).toBe('false')
  })
})
