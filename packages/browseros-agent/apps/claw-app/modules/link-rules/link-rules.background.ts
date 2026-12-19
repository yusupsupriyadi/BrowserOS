/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Keeps the browser's copy of the link rules current. GoatBrowser routes a
 * link from another app before any extension page runs, so it reads the rules
 * from a pref; the app rewrites that pref whenever the rules or the space
 * names they point at change.
 */

import { isGoatBrowser, setBrowserPref } from '@/modules/command-bar/browser-os'
import { LINK_RULES_PREF } from '@/modules/goatbrowser/goatbrowser-prefs'
import { loadSpaces, SPACES_KEY } from '@/modules/spaces/spaces.storage'
import { browserRules, LINK_RULES_KEY, parseRules } from './link-rules.model'

export async function syncLinkRules() {
  const [stored, state] = await Promise.all([
    chrome.storage.local.get(LINK_RULES_KEY),
    loadSpaces(),
  ])
  await setBrowserPref(
    LINK_RULES_PREF,
    browserRules(parseRules(stored[LINK_RULES_KEY]), state),
  )
}

export function registerLinkRules() {
  if (!isGoatBrowser()) return
  const sync = () => void syncLinkRules().catch(() => {})
  sync()
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes[LINK_RULES_KEY] || changes[SPACES_KEY])) {
      sync()
    }
  })
}
