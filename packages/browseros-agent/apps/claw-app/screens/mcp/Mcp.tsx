import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Harness } from '@/components/harness/harness.types'
import { Page } from '@/components/layout/Page'
import { PageHeader } from '@/components/layout/PageHeader'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { StateNote } from '@/components/layout/StateNote'
import { Skeleton } from '@/components/ui/skeleton'
import type { ConnectionState } from '@/modules/api/connections.hooks'
import { ClaudeDesktopCard } from './ClaudeDesktopCard'
import { ConnectionRow } from './ConnectionRow'
import { ManualSetupCard } from './ManualSetupCard'
import { McpAddressCard } from './McpAddressCard'
import { type ConnectedAgentsData, useConnectedAgentsData } from './mcp.data'

/**
 * Which AI agents can use GoatBrowser, and the one step to connect each
 * (design page 07, "Connected agents"): plain titled sections down one
 * column, no cards, with the agents as rows.
 */
export function Mcp() {
  const data = useConnectedAgentsData()

  return (
    <Page>
      {/* The address belongs to the lede: an agent that asks for a server URL
          needs nothing else, so it sits right under the page's opening line. */}
      <div className="flex flex-col gap-3.5">
        <PageHeader
          title="Connected agents"
          lede="These AI agents can use GoatBrowser to browse for you. Connect one, then restart it once so it can see GoatBrowser."
        />
        <McpAddressCard endpointUrl={data.endpointUrl} />
      </div>

      <ClaudeDesktopCard />

      {data.isError ? (
        <StateNote
          tone="error"
          icon={<TriangleAlert />}
          title="Couldn’t check your agents"
          hint="Check that GoatBrowser is running, then open this page again."
        />
      ) : data.isLoading ? (
        <Group id="agents-connected" title="Connected">
          <RowsSkeleton />
        </Group>
      ) : (
        <>
          <Group
            id="agents-connected"
            title="Connected"
            count={`${data.connectedCount} of ${data.total}`}
          >
            {data.connected.length ? (
              <AgentRows rows={data.connected} data={data} />
            ) : (
              <li className="text-[14px] text-muted-foreground leading-[21px]">
                {data.connectedCount === 0
                  ? 'No agents connected yet. Pick one below.'
                  : 'The ones you just connected stay below until you open this page again.'}
              </li>
            )}
          </Group>
          {data.notConnected.length ? (
            <Group id="agents-not-connected" title="Not connected yet">
              <AgentRows rows={data.notConnected} data={data} />
            </Group>
          ) : null}
        </>
      )}

      <ManualSetupCard endpointUrl={data.endpointUrl} />
    </Page>
  )
}

// ---------------------------------------------------------------------------

function Group({
  id,
  title,
  count,
  children,
}: {
  id: string
  title: string
  count?: string
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5">
      <SectionHeading id={id} title={title}>
        {count ? (
          <span className="text-[13px] text-muted-foreground tabular-nums leading-5">
            {count}
          </span>
        ) : null}
      </SectionHeading>
      <ul className="flex flex-col">{children}</ul>
    </section>
  )
}

function AgentRows({
  rows,
  data,
}: {
  rows: ConnectionState[]
  data: ConnectedAgentsData
}) {
  return rows.map((state) => {
    const harness = state.harness as Harness
    return (
      <ConnectionRow
        key={harness}
        state={state}
        isPending={data.pendingHarness === harness}
        errorMessage={data.errorFor(harness)}
        onConnect={() => data.connect(harness)}
        onDisconnect={() => data.disconnect(harness)}
      />
    )
  })
}

function RowsSkeleton() {
  return ['s1', 's2', 's3'].map((id) => (
    <li key={id} className="flex min-h-14 items-center gap-[11px] py-2">
      <Skeleton className="size-[13px] rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-9 w-20 rounded-md" />
    </li>
  ))
}
