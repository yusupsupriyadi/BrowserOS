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
import type { TelemetryState } from '@browseros/claw-api'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { parseHTML } from 'linkedom'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router'

const api = await import('@/modules/api/client')
const posthog = await import('./posthog')

const captured: { event: string; properties: Record<string, unknown> }[] = []
let capturing = true
mock.module('./posthog', () => ({
  ...posthog,
  applyTelemetry: () => {},
  isCapturing: () => capturing,
  // The real sanitizer adds the plan the way a sent event carries it.
  capture: (event: string, properties?: Record<string, unknown>) => {
    if (!capturing) return
    captured.push({
      event,
      properties: posthog.sanitizeProperties(properties ?? {}),
    })
  },
}))

mock.module('@/modules/api/client', () => ({
  ...api,
  apiClient: async () => ({
    getTelemetry: async (): Promise<TelemetryState> => ({
      distinctId: 'install-1',
      enabled: true,
      consent: true,
    }),
  }),
}))

const { Analytics } = await import('./Analytics')

afterAll(() => mock.restore())

const globalNames = ['window', 'document', 'navigator', 'HTMLElement'] as const
const globalDescriptors = new Map(
  globalNames.map((name) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ]),
)

let root: Root

function define(name: string, value: unknown) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value,
  })
}

async function settle() {
  for (let tick = 0; tick < 5; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
  }
}

beforeEach(async () => {
  captured.length = 0
  capturing = true
  posthog.setPlanContext(null)
  const dom = parseHTML(
    '<!doctype html><html><body><div id="root"></div></body></html>',
  )
  define('window', dom.window)
  define('document', dom.document)
  define('navigator', { userAgent: 'test' })
  define('HTMLElement', dom.window.HTMLElement)
  define('IS_REACT_ACT_ENVIRONMENT', true)
  const { createRoot } = await import('react-dom/client')
  root = createRoot(
    dom.document.getElementById('root') as unknown as HTMLElement,
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  posthog.setPlanContext(null)
  for (const [name, descriptor] of globalDescriptors) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor)
    else Reflect.deleteProperty(globalThis, name)
  }
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
})

describe('Analytics', () => {
  it('tests that app_opened is sent on a cold open', async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    await act(async () => {
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={['/']}>
            <Analytics />
          </MemoryRouter>
        </QueryClientProvider>,
      )
    })
    await settle()

    const appOpened = captured.filter((entry) => entry.event === 'app_opened')
    expect(appOpened.length).toBeGreaterThan(0)
  })
})
