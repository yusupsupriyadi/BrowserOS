/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Peek in pages: a link to another site clicked with Shift held, or clicked
 * in a space's pinned tab, opens in a floating window instead of here (Arc's
 * Peek). Inside a Peek or a quick-link window the page gets a small bar to
 * open it as a tab or close it; Escape closes a Peek. A quick-link window can
 * also send its page straight into one of the spaces.
 */

import { defineContentScript } from 'wxt/utils/define-content-script'
import type {
  PeekContextReply,
  PeekMessage,
} from '@/modules/peek/peek.background'
import { shouldPeek } from '@/modules/peek/peek.model'

const send = (message: PeekMessage) =>
  chrome.runtime.sendMessage(message).catch(() => null)

const BAR_STYLE = `
  :host { all: initial; }
  .bar {
    position: fixed; top: 10px; right: 12px; z-index: 2147483647;
    display: flex; gap: 4px; padding: 4px;
    background: #fdfcff; border: 1px solid #dcd9e5; border-radius: 10px;
    box-shadow: 0 2px 8px rgba(30, 24, 52, 0.12);
    font: 500 12px/16px system-ui, sans-serif;
  }
  button {
    all: unset; cursor: pointer; padding: 5px 10px; border-radius: 7px;
    color: #23212b;
  }
  button:hover { background: #e8e6ef; }
  button:focus-visible, select:focus-visible {
    outline: 2px solid #4a35b8; outline-offset: 1px;
  }
  select {
    font: inherit; color: #23212b; background: transparent; border: 0;
    cursor: pointer; padding: 4px 6px; border-radius: 7px;
  }
  select:hover { background: #e8e6ef; }
`

function addBar(kind: 'peek' | 'quick', spaces: PeekContextReply['spaces']) {
  const host = document.createElement('goat-peek-bar')
  const root = host.attachShadow({ mode: 'closed' })
  const style = document.createElement('style')
  style.textContent = BAR_STYLE
  const bar = document.createElement('div')
  bar.className = 'bar'
  bar.setAttribute('role', 'toolbar')
  bar.setAttribute(
    'aria-label',
    kind === 'peek' ? 'Peek controls' : 'Quick link controls',
  )
  const button = (label: string, message: PeekMessage) => {
    const element = document.createElement('button')
    element.type = 'button'
    element.textContent = label
    element.addEventListener('click', () => void send(message))
    return element
  }
  bar.append(button('Open as tab', { type: 'goat-peek:expand' }))
  if (kind === 'quick' && spaces.length > 0) {
    const move = document.createElement('select')
    move.setAttribute('aria-label', 'Move to space')
    const prompt = new Option('Move to…', '', true, true)
    prompt.disabled = true
    move.append(
      prompt,
      ...spaces.map((space) => new Option(space.name, space.id)),
    )
    move.addEventListener('change', () => {
      if (move.value) void send({ type: 'goat-peek:move', spaceId: move.value })
    })
    bar.append(move)
  }
  bar.append(button('Close', { type: 'goat-peek:close' }))
  root.append(style, bar)
  document.documentElement.append(host)
}

export default defineContentScript({
  matches: ['http://*/*', 'https://*/*'],
  runAt: 'document_idle',
  allFrames: false,
  async main() {
    const context = (await send({
      type: 'goat-peek:context',
    })) as PeekContextReply | null
    if (!context) return
    if (context.bar) {
      addBar(context.bar, context.spaces ?? [])
      if (context.bar === 'peek') {
        document.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && !event.defaultPrevented) {
            void send({ type: 'goat-peek:close' })
          }
        })
      }
    }

    document.addEventListener(
      'click',
      (event) => {
        const anchor = (event.target as Element | null)?.closest?.('a[href]')
        if (!(anchor instanceof HTMLAnchorElement)) return
        const peek = shouldPeek(event, anchor.href, location.href, {
          pinned: context.pinned,
          inPopup: context.bar !== null,
        })
        if (!peek) return
        event.preventDefault()
        event.stopPropagation()
        void send({ type: 'goat-peek:open', url: anchor.href })
      },
      true,
    )
  },
})
