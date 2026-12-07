import { NavLink } from 'react-router'
import { TaskRow } from '@/components/audit/TaskRow'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { Skeleton } from '@/components/ui/skeleton'
import { useSessions } from '@/modules/api/audit.hooks'
import { newestDraftableId } from '@/screens/skills/skills.helpers'

const RECENT_TASK_COUNT = 4

/** The last few tasks as readable rows, with the way into History. */
export function RecentActivity() {
  const query = useSessions({
    variables: { limit: RECENT_TASK_COUNT },
    // Home is the new tab page: poll so finished tasks appear without a reload.
    refetchInterval: 3000,
  })
  const tasks = (query.data?.pages ?? [])
    .flatMap((page) => page.items)
    .slice(0, RECENT_TASK_COUNT)
  const now = Date.now()
  const skillAlwaysId = newestDraftableId(tasks)

  return (
    <section
      aria-labelledby="recent-tasks"
      className="ph-no-capture flex flex-col gap-3"
    >
      <SectionHeading id="recent-tasks" title="Recent tasks">
        <NavLink to="/audit" className={TEXT_LINK_CLASS}>
          See all in History
        </NavLink>
      </SectionHeading>
      {query.isPending ? (
        <RowsSkeleton />
      ) : query.isError ? (
        <p className="text-[14px] text-muted-foreground leading-[21px]">
          Couldn’t load your recent tasks. Check that GoatBrowser is running,
          then reload this tab.
        </p>
      ) : tasks.length === 0 ? (
        <p className="text-[14px] text-muted-foreground leading-[21px]">
          Finished tasks show up here, with what the agent did.
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          {tasks.map((task) => (
            <TaskRow
              key={task.sessionId}
              task={task}
              now={now}
              skillAlways={task.sessionId === skillAlwaysId}
              skillPlace="home"
            />
          ))}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------

/** Rows of the same height as a task row, so the list does not jump on load. */
function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-1" aria-hidden>
      {['r1', 'r2', 'r3', 'r4'].map((id) => (
        <div key={id} className="flex min-h-14 items-center gap-[11px]">
          <Skeleton className="size-[13px] rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
