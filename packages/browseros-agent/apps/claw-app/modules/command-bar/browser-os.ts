/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Promise wrappers for the chrome.browserOS functions GoatBrowser adds. Each
 * resolves to a safe default when the API or the function is missing (an
 * older browser, or BrowserOS neo), so callers keep a fallback path.
 */

import { GOATBROWSER_EXTENSION_ID } from '@/modules/goatbrowser/goatbrowser-id'

type BrowserOS = typeof chrome.browserOS

/**
 * The same app ships in BrowserOS neo and in GoatBrowser. Features that need
 * GoatBrowser's browser (command bar, window colours, Peek, link rules) show
 * only when this copy is GoatBrowser's, known by its own extension ID.
 */
export const isGoatBrowser = () =>
  (globalThis as { chrome?: typeof chrome }).chrome?.runtime?.id ===
  GOATBROWSER_EXTENSION_ID

function call<T>(
  pick: (api: BrowserOS) => ((...args: never[]) => void) | undefined,
  args: unknown[],
  fallback: T,
): Promise<T> {
  const api = (globalThis as { chrome?: typeof chrome }).chrome?.browserOS
  const fn = api ? pick(api) : undefined
  if (!api || typeof fn !== 'function') return Promise.resolve(fallback)
  return new Promise((resolve) => {
    try {
      ;(fn as (...a: unknown[]) => void).call(api, ...args, (value: T) =>
        resolve(chrome.runtime?.lastError ? fallback : (value ?? fallback)),
      )
    } catch {
      resolve(fallback)
    }
  })
}

export const showCommandBar = (windowId?: number) =>
  call((api) => api.showCommandBar, [windowId], false)

/** Opens `text` as the omnibox would in a new tab; -1 when it could not. */
export const searchOrNavigate = (text: string, windowId?: number) =>
  call((api) => api.searchOrNavigate, [text, windowId], -1)

export const setWindowAccent = (windowId: number, color: string) =>
  call((api) => api.setWindowAccent, [windowId, color], false)

export const getQuickLinkWindows = () =>
  call<number[]>((api) => api.getQuickLinkWindows, [], [])

export const toggleSidebar = (windowId?: number) =>
  call((api) => api.toggleSidebar, [windowId], false)

/** A browseros.* pref's value, or null when it cannot be read. */
export const getBrowserPref = async (name: string) =>
  (
    await call<chrome.browserOS.PrefObject | null>(
      (api) => api.getPref,
      [name],
      null,
    )
  )?.value ?? null

export const setBrowserPref = (name: string, value: unknown) =>
  call((api) => api.setPref, [name, value, undefined], false)
