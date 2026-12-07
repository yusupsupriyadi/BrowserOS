import { History, Search, TriangleAlert } from 'lucide-react'
import { StateNote } from '@/components/layout/StateNote'
import { Button, ButtonLink } from '@/components/motion/button/base'

type AuditEmptyProps =
  | { variant: 'zero-tasks' }
  | { variant: 'error' }
  | { variant: 'search-miss'; search: string; onShowAll: () => void }

/** What History says when there is nothing to list, and the one way forward. */
export function AuditEmpty(props: AuditEmptyProps) {
  if (props.variant === 'zero-tasks') {
    return (
      <StateNote
        icon={<History />}
        title="No tasks yet"
        hint="When your AI agents use GoatBrowser, each task is saved here so you can see what it did."
        action={
          <ButtonLink href="#/mcp" variant="outline">
            Connect an agent
          </ButtonLink>
        }
      />
    )
  }
  if (props.variant === 'error') {
    return (
      <StateNote
        tone="error"
        icon={<TriangleAlert />}
        title="Couldn’t load your history"
        hint="Check that GoatBrowser is running, then open this page again."
      />
    )
  }
  return (
    <StateNote
      icon={<Search />}
      title={
        props.search
          ? `No tasks match “${props.search}”`
          : 'No tasks match these filters'
      }
      hint="Try a shorter word, or show all tasks."
      action={
        <Button variant="outline" onClick={props.onShowAll}>
          Show all tasks
        </Button>
      }
    />
  )
}
