/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Automatic picture-in-picture. GoatBrowser turns it on in the browser itself
 * (a playing video pops out when you leave its tab), and the on/off switch is
 * Chromium's own site setting: the extension API cannot change that content
 * setting, so this row opens the browser page that can.
 */

import { Button } from '@/components/motion/button/base'
import { isGoatBrowser } from '@/modules/command-bar/browser-os'
import { openInNewTab } from './HelpSettings'
import { SettingRow } from './settings.components'

const AUTO_PIP_SETTINGS_URL = 'chrome://settings/content/autoPictureInPicture'

export function AutoPipSetting() {
  if (!isGoatBrowser()) return null
  return (
    <SettingRow
      id="auto-picture-in-picture"
      title="Picture-in-picture when you switch tabs"
      description="A video that is playing moves into a small floating window when you leave its tab, and comes back when you return. The first time on each site, the window asks whether to keep doing it. Turn it off for every site, or for one, in the browser’s site settings."
      control={
        <Button
          variant="secondary"
          onClick={() => openInNewTab(AUTO_PIP_SETTINGS_URL)}
        >
          Open site settings
          <span className="sr-only"> (opens in a new tab)</span>
        </Button>
      }
    />
  )
}
