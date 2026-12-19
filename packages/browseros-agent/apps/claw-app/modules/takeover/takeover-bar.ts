/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The in-page takeover bar: a shadow-DOM control the human uses to hand control
 * back to a parked agent without leaving the blocked page. Built with plain DOM
 * (no framework) so the content script stays small. It follows the GoatBrowser
 * design (page 07, "Takeover bar" and "Takeover bar · kecil"): a card that
 * names GoatBrowser with its mark, because it rides a third-party page where
 * provenance matters, and says "Awaiting user input" in amber words.
 */

import { GOAT_MARK_SIMPLE_PATH } from '@browseros/shared/constants/goat-mark'
import type { TakeoverContext } from './takeover.types'

export interface TakeoverBarHandlers {
  onHandBack: (note: string) => void
}

export interface TakeoverBar {
  /** Show the bar for this context, or hide it when null. */
  update: (context: TakeoverContext | null) => void
  destroy: () => void
}

// Inlined so the bar renders inside its shadow root without a
// web-accessible-resource round trip or the page CSP blocking an <img>.
const MARK_SVG = `<svg viewBox="0 0 64 64" width="16" height="16" aria-hidden="true" focusable="false"><path d="${GOAT_MARK_SIMPLE_PATH}" fill="currentColor" fill-rule="evenodd"/></svg>`

// Lucide glyphs (hand, minus, chevron-right) at 14px, matching the app's icons.
const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`
const HAND_ICON = icon(
  '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
)
const MINUS_ICON = icon('<path d="M5 12h14"/>')
const CHEVRON_ICON = icon('<path d="m9 18 6-6-6-6"/>')

// The design's GoatBrowser tokens, scoped to the shadow root: the host page's
// styles never reach in, so the bar carries its own light and dark values and
// follows the visitor's colour scheme, as the extension pages do. The values
// mirror entrypoints/newtab/styles.css (violet accent, lavender greys); keep
// the two in step when the palette changes.
export const TAKEOVER_BAR_CSS = `
:host { all: initial; }
/* The all:initial reset plus explicit display rules below outrank the UA
   [hidden] default, so force it or minimize leaves both states on screen. */
[hidden] { display: none !important; }
.nt-root {
  --card: #fdfcff; --foreground: #23212b; --muted-foreground: #615e70;
  --border: #dcd9e5; --border-strong: #b4b0c2; --input: #8a8799;
  --primary: #4a35b8; --primary-foreground: #ffffff; --accent-ink: #3d2b9e;
  --amber: #b7791f; --amber-ink: #7a4e0b; --muted: #e8e6ef; --ring: #4a35b8;
  --shadow: rgba(30, 24, 52, 0.12);
  position: fixed; left: 16px; right: 16px; bottom: 16px; z-index: 2147483000;
  font-family: "Schibsted Grotesk Variable", "Schibsted Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  font-size: 14px; line-height: 21px; color: var(--foreground);
  -webkit-font-smoothing: antialiased;
}
@media (prefers-color-scheme: dark) {
  .nt-root {
    --card: #23222b; --foreground: #e7e5ef; --muted-foreground: #a6a3b3;
    --border: rgba(240, 236, 255, 0.14); --border-strong: #4b4856; --input: rgba(240, 236, 255, 0.4);
    --primary: #ad9eff; --primary-foreground: #1a1240; --accent-ink: #c4b9ff;
    --amber: #e3a94a; --amber-ink: #edbe6e; --muted: #29282f; --ring: #ad9eff;
    --shadow: rgba(0, 0, 0, 0.5);
  }
}
.nt-root svg { display: block; flex: 0 0 auto; }
.nt-root button { cursor: pointer; font: inherit; }
.nt-root button:focus-visible, .nt-note:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.nt-bar { max-width: 560px; margin: 0 auto; background: var(--card); border: 1px solid var(--border-strong);
  border-radius: 12px; box-shadow: 0 8px 24px var(--shadow); overflow: hidden; }
.nt-head { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px;
  border-bottom: 1px solid var(--border); box-sizing: border-box; }
.nt-mark { display: flex; color: var(--primary); }
.nt-brand { font-size: 13px; line-height: 20px; color: var(--accent-ink); }
.nt-spacer { flex: 1 1 auto; }
.nt-state { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
  font-size: 13px; line-height: 20px; color: var(--amber-ink); }
.nt-timer { font-size: 13px; line-height: 20px; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
.nt-head .nt-timer { margin-left: -2px; }
.nt-min { width: 28px; height: 28px; margin-left: 4px; padding: 0; display: flex; align-items: center; justify-content: center;
  border: 1px solid var(--input); border-radius: 6px; background: transparent; color: var(--foreground); }
.nt-min:hover { background: var(--muted); }
.nt-body { padding: 13px 16px 16px; }
.nt-title { font-size: 14px; line-height: 21px; }
.nt-title .nt-agent { font-weight: 600; }
.nt-title .nt-site { color: var(--accent-ink); }
.nt-reason { margin-top: 3px; font-size: 13px; line-height: 20px; }
.nt-resume { font-size: 13px; line-height: 20px; color: var(--muted-foreground); }
.nt-actions { display: flex; gap: 8px; align-items: center; margin-top: 10px; flex-wrap: wrap; }
.nt-note { flex: 1 1 200px; min-width: 150px; height: 36px; box-sizing: border-box; padding: 0 12px;
  border: 1px solid var(--input); border-radius: 8px; background: transparent;
  font: inherit; font-size: 13px; color: var(--foreground); }
.nt-note::placeholder { color: var(--muted-foreground); opacity: 1; }
.nt-handback { height: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: var(--primary);
  color: var(--primary-foreground); font-weight: 500; font-size: 14px; line-height: 21px; white-space: nowrap; }
/* A lighter hover would drop white text below AA; the deeper violet keeps it
   above 4.5:1 while still reading as a hover. */
.nt-handback:hover { background: var(--accent-ink); }
.nt-handback:disabled { opacity: 0.5; cursor: default; }
.nt-pill-btn { float: right; display: inline-flex; align-items: center; gap: 8px; max-width: 100%; height: 36px;
  box-sizing: border-box; padding: 0 10px; background: var(--card); color: var(--foreground);
  border: 1px solid var(--border-strong); border-radius: 10px; box-shadow: 0 8px 24px var(--shadow);
  font-size: 13px; line-height: 20px; }
.nt-pill-btn:hover { background: var(--muted); }
.nt-pill-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nt-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--amber); flex: 0 0 auto; }
.nt-pill-btn .nt-timer { margin-left: -2px; }
.nt-chev { display: flex; color: var(--muted-foreground); margin-left: -2px; }
/* A phone-width page cannot fit the brand word beside the status, so it is
   kept for screen readers only; the mark still shows whose bar this is. */
@media (max-width: 420px) {
  .nt-brand { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
}
`

function waitLabel(requestedAt: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - requestedAt) / 1000))
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

export function createTakeoverBar(
  root: HTMLElement,
  handlers: TakeoverBarHandlers,
): TakeoverBar {
  const doc = root.ownerDocument
  const el = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className?: string,
  ): HTMLElementTagNameMap[K] => {
    const node = doc.createElement(tag)
    if (className) node.className = className
    return node
  }

  const wrap = el('div', 'nt-root')
  wrap.hidden = true

  // Expanded bar.
  const bar = el('div', 'nt-bar')
  bar.setAttribute('role', 'region')
  bar.setAttribute('aria-label', 'GoatBrowser takeover')
  const head = el('div', 'nt-head')
  const mark = el('span', 'nt-mark')
  mark.innerHTML = MARK_SVG
  const brand = el('span', 'nt-brand')
  brand.textContent = 'GoatBrowser'
  const spacer = el('span', 'nt-spacer')
  const state = el('span', 'nt-state')
  state.innerHTML = HAND_ICON
  state.append('Awaiting user input')
  const timer = el('span', 'nt-timer')
  const minimize = el('button', 'nt-min')
  minimize.type = 'button'
  minimize.title = 'Minimize'
  minimize.setAttribute('aria-label', 'Minimize')
  minimize.innerHTML = MINUS_ICON
  head.append(mark, brand, spacer, state, timer, minimize)

  const body = el('div', 'nt-body')
  const title = el('div', 'nt-title')
  title.append("You're in control of ")
  const agent = el('b', 'nt-agent')
  const site = el('span', 'nt-site')
  title.append(agent, ' ', site)
  const reason = el('div', 'nt-reason')
  const resume = el('div', 'nt-resume')
  const actions = el('div', 'nt-actions')
  const note = el('input', 'nt-note')
  note.type = 'text'
  note.placeholder = 'note for the agent (optional)'
  note.setAttribute('aria-label', 'Note for the agent')
  const handback = el('button', 'nt-handback')
  handback.type = 'button'
  handback.textContent = 'Hand back to the agent'
  actions.append(note, handback)
  body.append(title, reason, resume, actions)
  bar.append(head, body)

  // Minimized pill.
  const pillBtn = el('button', 'nt-pill-btn')
  pillBtn.type = 'button'
  pillBtn.setAttribute('aria-label', 'Expand GoatBrowser takeover controls')
  const pillMark = el('span', 'nt-mark')
  pillMark.innerHTML = MARK_SVG
  const pillLabel = el('span', 'nt-pill-label')
  const dot = el('span', 'nt-dot')
  const pillTimer = el('span', 'nt-timer')
  const chev = el('span', 'nt-chev')
  chev.innerHTML = CHEVRON_ICON
  pillBtn.append(pillMark, pillLabel, dot, pillTimer, chev)
  pillBtn.hidden = true

  wrap.append(bar, pillBtn)
  root.append(wrap)

  let current: TakeoverContext | null = null
  let minimized = false

  const renderTimer = () => {
    if (!current) return
    const label = waitLabel(current.requestedAt, Date.now())
    timer.textContent = label
    pillTimer.textContent = label
  }

  const render = () => {
    if (!current) {
      wrap.hidden = true
      return
    }
    wrap.hidden = false
    agent.textContent = current.agentLabel
    site.textContent = current.site ? `on ${current.site}` : ''
    reason.textContent = current.reason
    resume.hidden = !current.resumeHint
    resume.textContent = current.resumeHint
      ? `When done, the agent resumes at: ${current.resumeHint}`
      : ''
    pillLabel.textContent = `${current.agentLabel} awaiting input`
    renderTimer()
    bar.hidden = minimized
    pillBtn.hidden = !minimized
  }

  minimize.addEventListener('click', () => {
    minimized = true
    render()
  })
  pillBtn.addEventListener('click', () => {
    minimized = false
    render()
  })
  handback.addEventListener('click', () => {
    handback.disabled = true
    handlers.onHandBack(note.value.trim())
  })

  // A light tick keeps the timer moving between the content script's polls.
  const ticker =
    typeof setInterval === 'function'
      ? setInterval(renderTimer, 1000)
      : undefined

  return {
    update(context) {
      const sameRequest =
        context != null &&
        current != null &&
        context.sessionId === current.sessionId &&
        context.requestedAt === current.requestedAt
      current = context
      // A new request (or reappearance) resets the per-request UI state.
      if (!sameRequest) {
        minimized = false
        note.value = ''
        handback.disabled = false
      }
      render()
    },
    destroy() {
      if (ticker !== undefined) clearInterval(ticker)
      wrap.remove()
    },
  }
}
