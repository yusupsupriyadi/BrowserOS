/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  mock,
} from 'bun:test'
import type { SessionSummary } from '@browseros/claw-api'
import { parseHTML } from 'linkedom'
import {
  act,
  cloneElement,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
} from 'react'
import type { Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useParams } from 'react-router'

const posthog = await import('@/modules/analytics/posthog')

interface Captured {
  event: string
  properties?: Record<string, unknown>
}
/** Every event this file captured, kept across tests: impressions count once per app load. */
const everCaptured: Captured[] = []
let captured: Captured[]
let clipboard: string[]
let rowClicks: number

mock.module('@/modules/analytics/posthog', () => ({
  ...posthog,
  capture: (event: string, properties?: Record<string, unknown>) => {
    everCaptured.push({ event, properties })
    captured.push({ event, properties })
  },
}))

mock.module('@/components/copy/CopyButton', () => ({
  CopyButton: ({ text, onCopied }: { text: string; onCopied?: () => void }) => (
    <button
      type="button"
      onClick={() => {
        clipboard.push(text)
        onCopied?.()
      }}
    >
      Copy {text}
    </button>
  ),
}))

const ModalOpen = createContext<{
  open: boolean
  setOpen: (open: boolean) => void
}>({ open: false, setOpen: () => undefined })

// The beUI center modal animates and measures the DOM, which linkedom cannot do; a plain dialog
// keeps its open state.
mock.module('@/components/motion/center-morph-modal', () => ({
  CenterMorphModal: ({
    open,
    onOpenChange,
    children,
  }: {
    open?: boolean
    onOpenChange?: (open: boolean) => void
    children: ReactNode
  }) => (
    <ModalOpen.Provider
      value={{ open: Boolean(open), setOpen: (next) => onOpenChange?.(next) }}
    >
      {children}
    </ModalOpen.Provider>
  ),
  CenterMorphModalContent: ({
    ariaLabel,
    children,
  }: {
    ariaLabel: string
    children: ReactNode
  }) =>
    useContext(ModalOpen).open ? (
      <div role="alertdialog" aria-label={ariaLabel}>
        {children}
      </div>
    ) : null,
  CenterMorphModalClose: ({
    children,
  }: {
    children: ReactElement<{ onClick?: () => void }>
  }) => {
    const modal = useContext(ModalOpen)
    return cloneElement(children, {
      onClick: () => {
        children.props.onClick?.()
        modal.setOpen(false)
      },
    })
  },
}))

const { MakeSkillButton } = await import('./MakeSkillButton')

afterAll(() => mock.restore())

const globalNames = [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Node',
  'Event',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'getComputedStyle',
] as const
const globalDescriptors = new Map(
  globalNames.map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]),
)

let root: Root
let container: HTMLElement

function define(name: string, value: unknown) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  })
}

function task(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    sessionId: 'f392a113',
    slug: 'claude-code',
    label: 'Claude Code',
    name: 'Browsed www.flipkart.com',
    site: 'www.flipkart.com',
    startedAt: Date.now() - 60_000,
    durationMs: 300_000,
    dispatchCount: 12,
    toolSequence: [],
    status: 'done',
    errorCount: 0,
    ...overrides,
  }
}

async function freshRoot() {
  const { createRoot } = await import('react-dom/client')
  root = createRoot(container)
}

beforeEach(async () => {
  clipboard = []
  captured = []
  rowClicks = 0
  const dom = parseHTML(
    '<!doctype html><html><body><div id="root"></div></body></html>',
  )
  define('window', dom.window)
  define('document', dom.document)
  define('navigator', dom.window.navigator)
  define('HTMLElement', dom.window.HTMLElement)
  define('Node', dom.window.Node)
  define('Event', dom.window.Event)
  define('requestAnimationFrame', (run: FrameRequestCallback) =>
    setTimeout(() => run(0), 0),
  )
  define('cancelAnimationFrame', (id: number) => clearTimeout(id))
  define('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  define('IS_REACT_ACT_ENVIRONMENT', true)
  container = dom.document.getElementById('root') as unknown as HTMLElement
  await freshRoot()
})

afterEach(async () => {
  await act(async () => root.unmount())
  for (const [name, descriptor] of globalDescriptors) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
})

async function settle(ticks = 4) {
  for (let tick = 0; tick < ticks; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5))
    })
  }
}

function countRowClick() {
  rowClicks += 1
}

/** Renders the button inside a link, the strictest place a row could put it. */
async function mount(
  summary: SessionSummary,
  where: { surface: 'row' | 'page'; place?: 'home' | 'history' } = {
    surface: 'page',
  },
) {
  await act(async () => {
    root.render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <RowLink onClick={countRowClick}>
                <MakeSkillButton
                  task={summary}
                  surface={where.surface}
                  place={where.place}
                />
              </RowLink>
            }
          />
          <Route path="/skills/:name" element={<SkillPage />} />
        </Routes>
      </MemoryRouter>,
    )
  })
  await settle()
}

/** A link around the button: its own click must not follow it. */
function RowLink({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <a href="/task" onClick={onClick}>
      {children}
    </a>
  )
}

function SkillPage() {
  const { name } = useParams()
  return <p>Skill page {name}</p>
}

function text(): string {
  return (container.textContent ?? '').replace(/\s+/g, ' ')
}

function button(label: string, within: ParentNode = container) {
  return [...within.querySelectorAll('button')].find(
    (candidate) => (candidate.textContent ?? '').trim() === label,
  )
}

async function click(target: Element | undefined) {
  if (!target) throw new Error('nothing to click')
  await act(async () => {
    target.dispatchEvent(new Event('click', { bubbles: true }))
  })
}

function dialog(label: string): Element | null {
  return container.querySelector(`[aria-label="${label}"]`)
}

describe('which tasks offer a skill', () => {
  it('tests that a finished task gets the button', async () => {
    await mount(task())
    expect(button('Make it a skill')).toBeDefined()
  })

  it('tests that a task stopped without errors gets the button', async () => {
    await mount(task({ status: 'cancelled', errorCount: 0 }))
    expect(button('Make it a skill')).toBeDefined()
  })

  it('tests that a task stopped after errors gets no button', async () => {
    await mount(task({ status: 'cancelled', errorCount: 1 }))
    expect(button('Make it a skill')).toBeUndefined()
  })

  it('tests that a one-step task gets no button', async () => {
    await mount(task({ dispatchCount: 1 }))
    expect(button('Make it a skill')).toBeUndefined()
  })
})

describe('making a skill from a task', () => {
  it('tests that the button hands the job to the agent, with no upsell', async () => {
    await mount(task())
    await click(button('Make it a skill'))
    expect(rowClicks).toBe(0)

    const asked = dialog('Make this a skill')
    expect(asked).not.toBeNull()
    expect(asked?.textContent).toContain(
      'Ask Claude Code to save it. Paste this into the chat where it did this task:',
    )
    expect(asked?.textContent).not.toContain('ultrafast')
    expect(asked?.querySelector('a[href="/pro"]')).toBeNull()
    expect(text()).not.toContain('Copied. Now paste it into Claude Code.')

    await click(
      button('Copy save this as a skill in GoatBrowser', asked ?? undefined),
    )
    expect(clipboard).toEqual(['save this as a skill in GoatBrowser'])
    expect(text()).toContain('Copied. Now paste it into Claude Code.')

    await click(button('Done', asked ?? undefined))
    await settle()
    expect(dialog('Make this a skill')).toBeNull()
    expect(captured).toContainEqual({
      event: 'skill_from_task_clicked',
      properties: { surface: 'task_page', plan: 'free' },
    })
    expect(captured).toContainEqual({
      event: 'free_make_skill_dialog_shown',
      properties: { surface: 'task_page' },
    })
    expect(captured).toContainEqual({
      event: 'free_make_skill_phrase_copied',
      properties: { surface: 'task_page' },
    })
  })

  it('tests that a task with a skill opens it instead', async () => {
    await mount(task({ skillName: 'neo-flipkart-phones-under-budget' }))
    expect(button('Make it a skill')).toBeUndefined()
    await click(button('Open skill'))

    expect(text()).toContain('Skill page neo-flipkart-phones-under-budget')
    expect(rowClicks).toBe(0)
    expect(captured.map((entry) => entry.event)).not.toContain(
      'skill_from_task_clicked',
    )
  })

  it('tests that the button counts as shown once per place', async () => {
    await mount(task(), { surface: 'row', place: 'home' })
    await act(async () => root.unmount())
    await freshRoot()
    await mount(task(), { surface: 'row', place: 'home' })

    const shown = everCaptured.filter(
      (entry) =>
        entry.event === 'skill_from_task_cta_shown' &&
        entry.properties?.surface === 'home',
    )
    expect(shown).toEqual([
      {
        event: 'skill_from_task_cta_shown',
        properties: { surface: 'home', plan: 'free' },
      },
    ])
  })
})
