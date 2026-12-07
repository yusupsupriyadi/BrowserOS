import type { SessionSummary } from '@browseros/claw-api'
import { ChevronDown, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { CopyButton } from '@/components/copy/CopyButton'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
} from '@/components/motion/collapsible'

interface TechnicalDetailsProps {
  session: SessionSummary
  dispatchCount: number
  /** Extra controls, such as the full step log. */
  children?: ReactNode
}

const dateTime = (ms: number) =>
  new Date(ms).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  })

/** The ids and numbers support may ask for, closed until someone wants them: one ruled row at the page's foot. */
export function TechnicalDetails({
  session,
  dispatchCount,
  children,
}: TechnicalDetailsProps) {
  const tokens = session.tokenUsage?.totalTokenEstimate
  const rows: [string, string][] = [
    ['Task id', session.sessionId],
    ['Name your AI gave it', session.slug],
    ['Steps recorded', dispatchCount.toLocaleString()],
    ['Tokens used', tokens != null ? tokens.toLocaleString() : 'Not measured'],
    ['Started', dateTime(session.startedAt)],
    ['Ended', session.endedAt ? dateTime(session.endedAt) : 'Still running'],
  ]

  return (
    <Collapsible className="flex flex-col border-border border-t">
      <CollapsibleTrigger className="flex min-h-0 w-full cursor-pointer items-center gap-2 rounded-sm px-0 py-3.5 text-left font-semibold text-[14px] text-foreground leading-[21px] outline-none hover:bg-transparent focus-visible:ring-2 focus-visible:ring-ring">
        <Wrench aria-hidden className="size-3.5 text-muted-foreground" />
        <span className="flex-1">Technical details</span>
        <CollapsibleIndicator>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </CollapsibleIndicator>
      </CollapsibleTrigger>
      <CollapsibleContent contentClassName="flex flex-col gap-4 pb-4">
        <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-6 gap-y-2 text-[13px] leading-5">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="m-0 break-all font-mono text-[13px] text-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <CopyButton
            text={session.sessionId}
            label="Copy task id"
            variant="outline"
          />
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
