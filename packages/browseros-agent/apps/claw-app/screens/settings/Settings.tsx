/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useQueryClient } from '@tanstack/react-query'
import { BellRing, Monitor, Moon, Sun } from 'lucide-react'
import { Page } from '@/components/layout/Page'
import { PageHeader } from '@/components/layout/PageHeader'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { Switch } from '@/components/motion/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/motion/tabs'
import { useTheme } from '@/components/theme-provider'
import { normalizeTheme } from '@/lib/theme/theme-storage'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import {
  useAgentSettings,
  useUpdateAgentSettings,
} from '@/modules/api/agent-settings.hooks'
import { useNotificationPermission } from '@/modules/attention/attention.hooks'
import { showTestNotification } from '@/modules/attention/attention-alerts'
import { toastApiError } from '@/modules/toast/toast'
import { AutoPipSetting } from './AutoPipSetting'
import { BackdropSetting } from './BackdropSetting'
import { HelpSettings } from './HelpSettings'
import { LinkRulesSettings } from './LinkRulesSettings'
import { PrivacySettings } from './PrivacySettings'
import { ShowSpaceNameSetting } from './ShowSpaceNameSetting'
import { StorageSettings } from './StorageSettings'
import { SettingRow, SettingsSection } from './settings.components'

const HUMAN_HELP_ID = 'human-help'
const CLEANUP_TIP_ID = 'task-cleanup-tip'
const THEME_ID = 'theme'

/** Every setting in one place, each in plain words (design page 07, "Settings"). */
export function Settings() {
  return (
    <Page>
      <PageHeader title="Settings" />
      <AgentSwitches />
      <Appearance />
      <LinkRulesSettings />
      <StorageSettings />
      <PrivacySettings />
      <HelpSettings />
    </Page>
  )
}

// ---------------------------------------------------------------------------

/** Server-owned switches that change what agents are told while they work. */
function AgentSwitches() {
  const settings = useAgentSettings()
  const updateSettings = useUpdateAgentSettings()
  const queryClient = useQueryClient()

  const handleHumanHelpChange = (humanHelpEnabled: boolean) => {
    updateSettings.mutate(
      { humanHelpEnabled },
      {
        onSuccess: (saved) => {
          queryClient.setQueryData(useAgentSettings.getKey(), saved)
          track(AnalyticsEvent.HumanHelpToggled, {
            enabled: saved.humanHelpEnabled,
          })
        },
      },
    )
  }

  const handleCleanupTipChange = (taskCleanupTipEnabled: boolean) => {
    updateSettings.mutate(
      { taskCleanupTipEnabled },
      {
        onSuccess: (saved) => {
          queryClient.setQueryData(useAgentSettings.getKey(), saved)
        },
      },
    )
  }

  if (settings.isError) {
    return (
      <SettingsSection title="While your AI works">
        <p
          role="alert"
          className="text-[14px] text-muted-foreground leading-[21px]"
        >
          Couldn’t load these settings. Check that GoatBrowser is running, then
          open this page again.
        </p>
      </SettingsSection>
    )
  }

  const busy = !settings.data || updateSettings.isPending

  return (
    <SettingsSection title="While your AI works">
      <SettingRow
        id={HUMAN_HELP_ID}
        title="Ask me when it gets stuck"
        description="If an agent needs you to sign in, type a code or solve a captcha, it waits and you get a notification. When this is off, agents ask you in their own app instead."
        control={
          <Switch
            ariaLabel="Ask me when it gets stuck"
            ariaDescribedBy={`${HUMAN_HELP_ID}-description`}
            // The server's default (on) until it answers, so the switch
            // does not flip on load unless the user turned it off.
            checked={settings.data?.humanHelpEnabled ?? true}
            onCheckedChange={handleHumanHelpChange}
            disabled={busy}
          />
        }
      >
        {(settings.data?.humanHelpEnabled ?? true) ? (
          <NotificationCheck />
        ) : null}
      </SettingRow>
      <SettingRow
        id={CLEANUP_TIP_ID}
        title="Tidy up when a task finishes"
        description="Your AI agents close the pages they opened once they’re done."
        control={
          <Switch
            ariaLabel="Tidy up when a task finishes"
            ariaDescribedBy={`${CLEANUP_TIP_ID}-description`}
            checked={settings.data?.taskCleanupTipEnabled ?? true}
            onCheckedChange={handleCleanupTipChange}
            disabled={busy}
          />
        }
      >
        {/* One alert for every switch in this section, under its last row. */}
        {updateSettings.isError ? (
          <p role="alert" className="text-[13px] text-red-ink leading-5">
            Couldn’t save that setting. Try again.
          </p>
        ) : null}
      </SettingRow>
    </SettingsSection>
  )
}

/**
 * Lets the person see what a notification looks like, which is also when
 * macOS first asks to allow them, and says plainly if the Mac blocks them.
 */
function NotificationCheck() {
  const permission = useNotificationPermission()
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() =>
          showTestNotification()
            .catch((error) =>
              toastApiError('Couldn’t show a notification', error),
            )
            .finally(() => void permission.refetch())
        }
        className={TEXT_LINK_CLASS}
      >
        <BellRing aria-hidden className="size-3.5" />
        Send a test notification
      </button>
      {permission.data === 'denied' ? (
        <p role="status" className="text-[13px] text-amber-ink leading-5">
          Your Mac is blocking notifications from GoatBrowser. To allow them,
          open System Settings, click Notifications, then GoatBrowser.
        </p>
      ) : null}
    </div>
  )
}

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'Match browser', Icon: Monitor },
] as const

/** Light, dark, or whatever GoatBrowser itself is set to. */
function Appearance() {
  const { theme, setTheme } = useTheme()
  return (
    <SettingsSection title="Appearance">
      <SettingRow
        id={THEME_ID}
        title="Theme"
        description="Match browser follows your GoatBrowser appearance setting."
        control={
          <Tabs
            variant="segment"
            value={theme}
            onValueChange={(value) => setTheme(normalizeTheme(value))}
          >
            <TabsList
              aria-label="Theme"
              aria-describedby={`${THEME_ID}-description`}
              className="gap-1 bg-transparent p-0"
            >
              {THEME_OPTIONS.map(({ value, label, Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  icon={<Icon className="size-3.5" />}
                  className="h-7 px-2.5 font-normal text-[13px]"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        }
      />
      <BackdropSetting />
      <ShowSpaceNameSetting />
      <AutoPipSetting />
    </SettingsSection>
  )
}
