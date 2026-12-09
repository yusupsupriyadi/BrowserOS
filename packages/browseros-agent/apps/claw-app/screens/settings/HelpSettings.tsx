import { useNavigate } from 'react-router'
import { Button } from '@/components/motion/button/base'
import { SettingRow, SettingsSection } from './settings.components'

export const GUIDE_URL = 'https://github.com/yusupsupriyadi/BrowserOS'
export const SUPPORT_DETAILS_ROUTE = '/diagnostics'

/**
 * Opens a page in a new browser tab through the tabs API, which the extension
 * holds and which also opens targets that a plain link would be blocked from.
 */
export function openInNewTab(url: string): void {
  chrome.tabs.create({ url })
}

/** The guide, and the details support asks for when something isn't working. */
export function HelpSettings() {
  const navigate = useNavigate()
  return (
    <SettingsSection title="Help">
      <SettingRow
        id="guide"
        title="Read the guide"
        description="Step-by-step help for setting up and using GoatBrowser."
        control={
          <Button variant="secondary" onClick={() => openInNewTab(GUIDE_URL)}>
            Open guide
            <span className="sr-only"> (opens in a new tab)</span>
          </Button>
        }
      />
      <SettingRow
        id="support-details"
        title="Details for support"
        description="Version and system details to share when something isn’t working."
        control={
          <Button
            variant="secondary"
            onClick={() => navigate(SUPPORT_DETAILS_ROUTE)}
          >
            View details
          </Button>
        }
      />
    </SettingsSection>
  )
}
