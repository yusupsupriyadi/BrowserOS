import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, CircleCheck, CircleX, ShieldCheck } from 'lucide-react'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleIndicator,
  CollapsibleTrigger,
} from '@/components/motion/collapsible'
import { Switch } from '@/components/motion/switch'
import { cn } from '@/lib/utils'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import { applyTelemetry } from '@/modules/analytics/posthog'
import {
  TELEMETRY_QUERY_KEY,
  useSetTelemetryConsent,
  useTelemetryState,
} from '@/modules/analytics/telemetry.hooks'
import { SettingRow, SettingsSection } from './settings.components'

const SHARE_ID = 'share-usage'

const COLLECTED = [
  'Which AI agents you connect',
  'Which GoatBrowser screens you open',
]

const NEVER_COLLECTED = [
  'The pages you browse',
  'What you ask your AI agents',
  'What your agents send or get back',
  'Anything on a page',
  'Your tasks, history or playback',
  'Your account or personal details',
]

/**
 * The one consent switch for usage analytics. It is server-owned, so the
 * same answer governs this app and the local server's telemetry.
 */
export function PrivacySettings() {
  const { data } = useTelemetryState()
  const setConsent = useSetTelemetryConsent()
  const queryClient = useQueryClient()
  const distinctId = data?.distinctId

  const handleChange = (consent: boolean) => {
    if (!distinctId) return
    setConsent.mutate(
      { consent },
      {
        onSuccess: (state) => {
          queryClient.setQueryData(TELEMETRY_QUERY_KEY, state)
          // Follows the server's effective state (it honours the kill switch),
          // ordered so the opt-out event still sends while capture is live
          // and the opt-in event sends after it starts.
          if (state.enabled) {
            applyTelemetry({ distinctId: state.distinctId, enabled: true })
            track(AnalyticsEvent.OptOutToggled, { enabled: true })
          } else {
            track(AnalyticsEvent.OptOutToggled, { enabled: false })
            applyTelemetry({ distinctId: state.distinctId, enabled: false })
          }
        },
      },
    )
  }

  return (
    <SettingsSection title="Privacy">
      <SettingRow
        id={SHARE_ID}
        title="Share anonymous usage"
        description="Helps us improve GoatBrowser. We never see the pages you visit, what you ask, or what’s on a page."
        control={
          <Switch
            ariaLabel="Share anonymous usage"
            ariaDescribedBy={`${SHARE_ID}-description`}
            checked={data?.consent ?? false}
            onCheckedChange={handleChange}
            disabled={!distinctId || setConsent.isPending}
          />
        }
      >
        {setConsent.isError ? (
          <p role="alert" className="text-[13px] text-red-ink leading-5">
            Couldn’t save that. Try again.
          </p>
        ) : null}
        <Collapsible className="flex flex-col">
          {/* The design's quiet link with a shield; the chevron turns so the
              open state shows in the link itself, not only to screen readers. */}
          <CollapsibleTrigger
            className={cn(
              TEXT_LINK_CLASS,
              'min-h-0 p-0 font-normal hover:bg-transparent',
            )}
          >
            <ShieldCheck aria-hidden className="size-3.5" />
            What we collect
            <CollapsibleIndicator>
              <ChevronDown aria-hidden className="size-3.5" />
            </CollapsibleIndicator>
          </CollapsibleTrigger>
          <CollapsibleContent contentClassName="flex flex-col gap-3 pt-3">
            <p className="text-[13px] text-muted-foreground leading-5">
              Only anonymous usage, combined with everyone else’s, to make
              GoatBrowser better.
            </p>
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <CollectList
                title="We collect"
                items={COLLECTED}
                icon={CircleCheck}
                iconClassName="text-green-ink"
              />
              <CollectList
                title="We never collect"
                items={NEVER_COLLECTED}
                icon={CircleX}
                iconClassName="text-red-ink"
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </SettingRow>
    </SettingsSection>
  )
}

// ---------------------------------------------------------------------------

function CollectList({
  title,
  items,
  icon: Icon,
  iconClassName,
}: {
  title: string
  items: string[]
  icon: typeof CircleCheck
  iconClassName: string
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="font-semibold text-[13px] text-foreground leading-5">
        {title}
      </h3>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li
            key={item}
            className="flex gap-2 text-[13px] text-muted-foreground leading-5"
          >
            <Icon
              aria-hidden
              className={cn('mt-[3px] size-3.5 shrink-0', iconClassName)}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
