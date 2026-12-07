import { useState } from 'react'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { ManualSetupDialog } from './ManualSetupDialog'

interface ManualSetupCardProps {
  /** Endpoint URL from the page, passed through to the dialog. */
  endpointUrl: string | null
}

/**
 * The way in for an agent that is not listed. It sits last on purpose:
 * someone who scanned the rows without finding theirs reads this next.
 */
export function ManualSetupCard({ endpointUrl }: ManualSetupCardProps) {
  const [open, setOpen] = useState(false)

  return (
    <section
      aria-labelledby="manual-setup-heading"
      className="flex flex-col gap-1"
    >
      <SectionHeading id="manual-setup-heading" title="Using another agent?" />
      <p className="text-[14px] text-muted-foreground leading-[21px]">
        If yours is not listed, you can connect it by hand. It takes two copy
        and paste steps.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={TEXT_LINK_CLASS}
      >
        Set it up by hand
      </button>
      <ManualSetupDialog
        open={open}
        onOpenChange={setOpen}
        endpointUrl={endpointUrl}
      />
    </section>
  )
}
