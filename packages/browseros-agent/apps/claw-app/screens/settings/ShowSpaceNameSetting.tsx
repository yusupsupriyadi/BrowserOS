/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Switch } from '@/components/motion/switch'
import {
  setSidebarShowSpaceName,
  useShowSpaceName,
} from '@/lib/sidebar-settings'
import { SettingRow } from './settings.components'

const SHOW_SPACE_NAME_ID = 'show-space-name'

export function ShowSpaceNameSetting() {
  const show = useShowSpaceName()
  return (
    <SettingRow
      id={SHOW_SPACE_NAME_ID}
      title="Show space name"
      description="Shows the space's name above its tabs in the sidebar. When it is off, the space menu sits on the line between pinned and open tabs."
      control={
        <Switch
          ariaLabel="Show space name"
          ariaDescribedBy={`${SHOW_SPACE_NAME_ID}-description`}
          checked={show}
          onCheckedChange={setSidebarShowSpaceName}
        />
      }
    />
  )
}
