/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * GoatBrowser's window backdrop switch. The browser reads the pref once when
 * it starts and makes its windows translucent over the Windows 11 backdrop,
 * so a change shows after a restart.
 */

import { useEffect, useState } from 'react'
import { Switch } from '@/components/motion/switch'
import {
  getBrowserPref,
  isGoatBrowser,
  setBrowserPref,
} from '@/modules/command-bar/browser-os'
import { BACKDROP_PREF } from '@/modules/goatbrowser/goatbrowser-prefs'
import { SettingRow } from './settings.components'

const BACKDROP_ID = 'window-backdrop'

export function BackdropSetting() {
  return isGoatBrowser() ? <BackdropRow /> : null
}

function BackdropRow() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [changed, setChanged] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    void getBrowserPref(BACKDROP_PREF).then((value) => {
      if (alive) setEnabled(value === true)
    })
    return () => {
      alive = false
    }
  }, [])

  const handleChange = async (next: boolean) => {
    setEnabled(next)
    const saved = await setBrowserPref(BACKDROP_PREF, next)
    setFailed(!saved)
    if (saved) setChanged(true)
    else setEnabled(!next)
  }

  return (
    <SettingRow
      id={BACKDROP_ID}
      title="Window backdrop"
      description="Lets your desktop show softly through the window frame and sidebar, in place of the space colour. Needs Windows 11."
      control={
        <Switch
          ariaLabel="Window backdrop"
          ariaDescribedBy={`${BACKDROP_ID}-description`}
          checked={enabled ?? false}
          onCheckedChange={(next) => void handleChange(next)}
          disabled={enabled === null}
        />
      }
    >
      {failed ? (
        <p role="alert" className="text-[13px] text-red-ink leading-5">
          Couldn’t save that setting. Try again.
        </p>
      ) : changed ? (
        <p
          role="status"
          className="text-[13px] text-muted-foreground leading-5"
        >
          Restart GoatBrowser to see the change.
        </p>
      ) : null}
    </SettingRow>
  )
}
