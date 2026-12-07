import { AuditEmpty } from '@/components/audit/AuditEmpty'
import { FilterBar } from '@/components/audit/FilterBar'
import { TaskRow } from '@/components/audit/TaskRow'
import { Page } from '@/components/layout/Page'
import { PageHeader } from '@/components/layout/PageHeader'
import { StatefulButton } from '@/components/motion/button/stateful'
import { Skeleton } from '@/components/ui/skeleton'
import { newestDraftableId } from '@/screens/skills/skills.helpers'
import { HISTORY_PAGE_SIZE, useAuditScreenData } from './audit.data'

/** Everything your AI agents did with GoatBrowser, newest first, grouped by day. */
export function Audit() {
  const data = useAuditScreenData()
  const { filters } = data
  const now = Date.now()
  const skillAlwaysId = newestDraftableId(
    data.groups.flatMap((group) => group.tasks),
  )
  const showFilters =
    !data.isError && (data.loadedCount > 0 || data.hasActiveFilters)

  return (
    <Page>
      {/* The filters sit close under the title (16px, design page 08), so
          they read as part of the header rather than the first section. */}
      <div className="flex flex-col gap-4">
        <PageHeader
          title="History"
          lede="Everything your AI agents did with GoatBrowser, newest first. Open a task to see what happened."
        />
        {showFilters ? (
          <FilterBar
            search={filters.search}
            view={filters.view}
            agentSlug={filters.agentSlug}
            agentOptions={data.agentOptions}
            onSearchChange={data.setSearch}
            onViewChange={data.setView}
            onAgentChange={data.setAgentFilter}
          />
        ) : null}
      </div>

      {data.isError ? (
        <AuditEmpty variant="error" />
      ) : data.isLoading ? (
        <DaySkeleton />
      ) : data.groups.length === 0 ? (
        data.hasActiveFilters ? (
          <AuditEmpty
            variant="search-miss"
            search={filters.search}
            onShowAll={data.clearFilters}
          />
        ) : (
          <AuditEmpty variant="zero-tasks" />
        )
      ) : (
        <div className="-mt-4 flex flex-col gap-6">
          {data.groups.map((group) => (
            <section
              key={group.key}
              aria-labelledby={`day-${group.key}`}
              className="flex flex-col gap-1"
            >
              <h2
                id={`day-${group.key}`}
                className="font-semibold text-[12px] text-muted-foreground leading-4"
              >
                {group.label}
              </h2>
              <div className="flex flex-col gap-1">
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.sessionId}
                    task={task}
                    now={now}
                    timeOnly
                    skillAlways={task.sessionId === skillAlwaysId}
                  />
                ))}
              </div>
            </section>
          ))}
          <LoadMore
            hasNextPage={data.hasNextPage}
            isFetching={data.isFetchingNextPage}
            loadedCount={data.loadedCount}
            onLoad={data.fetchNextPage}
          />
        </div>
      )}
    </Page>
  )
}

// ---------------------------------------------------------------------------

/** How far below the viewport the next page starts loading. */
const PRELOAD_MARGIN = '600px 0px'

/**
 * Loads the next page as the end of the list nears the viewport. The button
 * stays for keyboards and for anyone who scrolls faster than the network.
 */
function LoadMore({
  hasNextPage,
  isFetching,
  loadedCount,
  onLoad,
}: {
  hasNextPage: boolean
  isFetching: boolean
  loadedCount: number
  onLoad: () => void
}) {
  if (!hasNextPage) {
    return loadedCount > HISTORY_PAGE_SIZE ? (
      <p className="self-center text-[13px] text-muted-foreground">
        That’s everything in your history.
      </p>
    ) : null
  }

  // The observer is DOM state; the ref callback's cleanup disconnects it.
  const watch = (node: HTMLDivElement | null) => {
    if (!node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onLoad()
      },
      { rootMargin: PRELOAD_MARGIN },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }

  return (
    <div ref={watch} className="flex flex-col items-center gap-3">
      {isFetching ? <RowsSkeleton count={2} /> : null}
      <StatefulButton
        variant="secondary"
        state={isFetching ? 'loading' : 'idle'}
        loadingText="Loading older tasks"
        onClick={onLoad}
        disabled={isFetching}
      >
        Show older tasks
      </StatefulButton>
    </div>
  )
}

function DaySkeleton() {
  return (
    <div className="-mt-4 flex flex-col gap-1" aria-hidden>
      <Skeleton className="h-3 w-12" />
      <RowsSkeleton count={4} />
    </div>
  )
}

/** Placeholder rows the height of a task row, so the list does not jump. */
function RowsSkeleton({ count }: { count: number }) {
  return (
    <div className="flex w-full flex-col gap-1">
      {Array.from({ length: count }, (_, index) => `row-${index}`).map((id) => (
        <div key={id} className="flex min-h-14 items-center gap-[11px]">
          <Skeleton className="size-[13px] rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-3.5 w-12" />
        </div>
      ))}
    </div>
  )
}
