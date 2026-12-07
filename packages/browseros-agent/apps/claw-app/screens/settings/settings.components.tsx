import { type ReactNode, useId } from 'react'
import { SectionHeading } from '@/components/layout/SectionHeading'

/**
 * One titled group of settings (design page 07, "Settings"): a section title,
 * then its rows as plain lines with no card or dividers between them.
 */
export function SettingsSection({
  title,
  children,
  after,
}: {
  title: string
  children: ReactNode
  /** Shown under the rows, such as an explanation that opens. */
  after?: ReactNode
}) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <SectionHeading id={headingId} title={title} />
      <div className="flex flex-col gap-5">{children}</div>
      {after}
    </section>
  )
}

/**
 * A setting's title and plain explanation, with its control at the right end
 * of the title line. Anything that belongs to the setting, such as a test
 * link, a warning or an error, sits under the explanation.
 */
export function SettingRow({
  id,
  title,
  description,
  control,
  children,
}: {
  /** Prefix for the title and description ids the control points at. */
  id: string
  title: ReactNode
  description: ReactNode
  control?: ReactNode
  /** Anything below the row, such as an error or an extra field. */
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-px">
          <span
            id={`${id}-title`}
            className="text-[14px] text-foreground leading-[21px]"
          >
            {title}
          </span>
          <div
            id={`${id}-description`}
            className="max-w-[640px] text-[13px] text-muted-foreground leading-5"
          >
            {description}
          </div>
        </div>
        {/* Centred on the 21px title line, so a switch sits level with it. */}
        {control ? (
          <div className="flex min-h-[21px] shrink-0 items-center">
            {control}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  )
}
