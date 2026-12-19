/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The sidebar's media row, above the space switcher: the favicon and title of
 * the tab that played sound last, with play/pause and mute. Clicking the title
 * brings that tab forward, in whatever space it lives. Empty when no tab in
 * the window has played sound.
 */

import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  activateMediaTab,
  pickMediaTab,
  setTabMuted,
  togglePlayPause,
} from '@/modules/spaces/spaces.media'
import { PageIcon } from './sidebar-rows'

const BUTTON_CLASSES =
  'grid size-6 cursor-pointer place-items-center rounded text-muted-foreground transition-colors hover:bg-card/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40'

/** What the last play/pause click did, until the tab's audible flag agrees. */
interface PlayGuess {
  id: number
  playing: boolean
  /** The tab's `audible` when the guess was made; a change ends the guess. */
  audible: boolean
}

export function MediaControls({ tabs }: { tabs: readonly chrome.tabs.Tab[] }) {
  const [lastId, setLastId] = useState<number>()
  const mediaTab = useMemo(() => pickMediaTab(tabs, lastId), [tabs, lastId])
  const [guess, setGuess] = useState<PlayGuess | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setLastId(mediaTab?.id)
  }, [mediaTab?.id])

  if (!mediaTab) return null

  // Chrome flips `audible` a moment after playback changes, so the button
  // shows the click's outcome until the flag catches up.
  const playing =
    guess && guess.id === mediaTab.id && guess.audible === mediaTab.audible
      ? guess.playing
      : mediaTab.audible

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  const togglePlay = () =>
    run(async () => {
      const nowPlaying = await togglePlayPause(mediaTab.id)
      if (nowPlaying !== null) {
        setGuess({
          id: mediaTab.id,
          playing: nowPlaying,
          audible: mediaTab.audible,
        })
      }
    })

  return (
    <div
      id="sidebar-media-controls"
      className="flex h-9 shrink-0 items-center gap-1 border-border/50 border-t px-2"
    >
      <button
        type="button"
        onClick={() => void run(() => activateMediaTab(mediaTab.id))}
        disabled={busy}
        aria-label={`Go to ${mediaTab.title}`}
        title={mediaTab.title}
        className="flex h-7 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded px-1.5 text-left transition-colors hover:bg-card/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
      >
        <PageIcon url={mediaTab.url} favIconUrl={mediaTab.favIconUrl} />
        <span className="truncate text-[12px] text-foreground leading-4">
          {mediaTab.title}
        </span>
      </button>
      <button
        type="button"
        onClick={() => void togglePlay()}
        disabled={busy}
        aria-label={playing ? 'Pause' : 'Play'}
        className={BUTTON_CLASSES}
      >
        {playing ? (
          <Pause aria-hidden className="size-3.5" />
        ) : (
          <Play aria-hidden className="size-3.5" />
        )}
      </button>
      <button
        type="button"
        onClick={() =>
          void run(() => setTabMuted(mediaTab.id, !mediaTab.muted))
        }
        disabled={busy}
        aria-label={mediaTab.muted ? 'Unmute' : 'Mute'}
        className={BUTTON_CLASSES}
      >
        {mediaTab.muted ? (
          <VolumeX aria-hidden className="size-3.5" />
        ) : (
          <Volume2 aria-hidden className="size-3.5" />
        )}
      </button>
    </div>
  )
}
