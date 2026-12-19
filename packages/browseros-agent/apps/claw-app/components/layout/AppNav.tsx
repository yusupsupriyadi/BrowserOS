/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { isUserFacingHarness } from '@/components/harness/harness.types'
import { AnimatedBadge } from '@/components/motion/animated-badge'
import { cn } from '@/lib/utils'
import { useLiveSessions } from '@/modules/api/audit.hooks'
import { useConnections } from '@/modules/api/connections.hooks'
import { useAttentionTitle } from '@/modules/attention/attention.hooks'
import {
  isNavItemActive,
  type NavItem,
  primaryNavItems,
  settingsNavItem,
} from './app-nav.data'

// Shared by the text tabs and the Settings icon button: the violet tint marks
// the current page with a filled shape as well as a colour change.
const NAV_TARGET_CLASS =
  'outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring'
const NAV_IDLE_CLASS = 'text-muted-foreground hover:bg-muted hover:text-ink'
const NAV_ACTIVE_CLASS = 'bg-accent-tint text-accent-ink'

function NavTab({ item, badge }: { item: NavItem; badge?: ReactNode }) {
  const { pathname } = useLocation()
  const active = isNavItemActive(item.to, pathname)
  return (
    <Link
      to={item.to}
      aria-current={active ? 'page' : undefined}
      className={cn(
        NAV_TARGET_CLASS,
        'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-medium text-[14px] leading-[18px] sm:px-3 md:h-8',
        active ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS,
      )}
    >
      {item.name}
      {badge}
    </Link>
  )
}

/**
 * The top row of the content card (design page 07, "Minimal / Nav"): the
 * extension's destinations as text tabs on the left, the connected agents
 * status and the Settings button on the right. It replaces the extension's own
 * sidebar, because the GoatBrowser window already has one for tabs.
 */
export function AppNav() {
  const { pathname } = useLocation()
  const settingsActive = isNavItemActive(settingsNavItem.to, pathname)
  return (
    <header
      id="app-nav"
      className="sticky top-0 z-30 flex min-h-14 items-center gap-3 bg-card px-4 md:px-6"
    >
      <nav
        aria-label="Main"
        className="-mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 py-1"
      >
        {primaryNavItems.map((item) => (
          <NavTab
            key={item.to}
            item={item}
            badge={item.to === '/' ? <NeedsYouCount /> : undefined}
          />
        ))}
      </nav>
      <ConnectedAgentsStatus />
      <Link
        to={settingsNavItem.to}
        aria-label={settingsNavItem.name}
        aria-current={settingsActive ? 'page' : undefined}
        className={cn(
          NAV_TARGET_CLASS,
          'grid size-11 shrink-0 place-items-center rounded-md md:size-8',
          settingsActive ? NAV_ACTIVE_CLASS : NAV_IDLE_CLASS,
        )}
      >
        <Settings aria-hidden className="size-4" />
      </Link>
    </header>
  )
}

// ---------------------------------------------------------------------------

/** How many agents are waiting on a person right now, shown on the Home tab. */
function NeedsYouCount() {
  // Same query key as Home's live view, so this adds no extra request there.
  const live = useLiveSessions({ refetchInterval: 5000 })
  const count =
    live.data?.items.filter((session) => session.live?.helpRequest).length ?? 0
  useAttentionTitle(count)
  if (count === 0) return null
  return (
    <AnimatedBadge
      status="warning"
      size="sm"
      showIcon={false}
      aria-label={`${count} ${count === 1 ? 'agent needs' : 'agents need'} you`}
    >
      {count}
    </AnimatedBadge>
  )
}

/**
 * The connected agents in words, leading to the Connected agents page. Hidden
 * on narrow windows, where the Agents tab already leads there.
 */
function ConnectedAgentsStatus() {
  const connections = useConnections()
  if (!connections.data) return null
  const connected = connections.data.items.filter(
    (c) => c.installed && isUserFacingHarness(c.harness),
  ).length
  const label =
    connected === 0
      ? 'No agents connected yet'
      : `${connected} ${connected === 1 ? 'agent' : 'agents'} connected`
  return (
    <Link
      to="/mcp"
      className="hidden shrink-0 rounded-sm text-[13px] text-muted-foreground leading-5 outline-none transition-colors hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-ring md:inline"
    >
      {label}
    </Link>
  )
}
