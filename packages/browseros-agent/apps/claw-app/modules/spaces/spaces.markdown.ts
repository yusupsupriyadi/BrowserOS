/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * "Copy space as Markdown": the space name as a heading, its pins as a list
 * of links (folders nest their pins), then its Today tabs under their own
 * heading. The text goes to the clipboard only.
 */

import { pinnedTree } from './spaces.model'
import type { Space, SpacesState } from './spaces.types'

type Tab = chrome.tabs.Tab

/**
 * Escapes the characters that would change how a title renders: emphasis,
 * code, link brackets and HTML. Dots, dashes and the rest stay readable,
 * since in a list item's text they cannot start a new block.
 */
function escapeMarkdown(text: string): string {
  return text.replace(/[\\`*_[\]<>]/g, '\\$&')
}

/** A link target; angle brackets keep spaces and parentheses inside it. */
function linkTarget(url: string): string {
  return /[\s()<>]/.test(url)
    ? `<${url.replace(/[<>\s]/g, encodeURIComponent)}>`
    : url
}

function renderPin(url: string, title: string): string {
  return `[${escapeMarkdown(title || url)}](${linkTarget(url)})`
}

export function spaceAsMarkdown(
  state: SpacesState,
  space: Space,
  todayTabs: readonly Tab[] = [],
): string {
  const lines: string[] = []

  lines.push(`# ${escapeMarkdown(space.name)}`)
  lines.push('')

  const pinned = pinnedTree(state.pinned[space.id] ?? [])
  if (pinned.length > 0) {
    for (const node of pinned) {
      if ('folder' in node) {
        lines.push(`- ${escapeMarkdown(node.folder.name)}`)
        for (const tab of node.tabs) {
          lines.push(`  - ${renderPin(tab.url, tab.title)}`)
        }
      } else {
        lines.push(`- ${renderPin(node.url, node.title)}`)
      }
    }
    lines.push('')
  }

  if (todayTabs.length > 0) {
    lines.push('## Today')
    lines.push('')
    for (const tab of todayTabs) {
      const url = tab.url || tab.pendingUrl
      if (url) lines.push(`- ${renderPin(url, tab.title ?? '')}`)
    }
  }

  return lines.join('\n')
}
