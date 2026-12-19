/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The sidebar's media row: which tab it controls, and the play, pause, mute
 * and switch actions behind its buttons. Chrome reports `audible` only while
 * a tab is making sound (for a couple of seconds after), so the row follows
 * the most recently audible tab and keeps showing it once paused; otherwise
 * pausing from the sidebar would hide the button that resumes it.
 */

type Tab = chrome.tabs.Tab

export interface MediaTabInfo {
  id: number
  title: string
  favIconUrl?: string
  url?: string
  muted: boolean
  /** Making sound now. A paused or silent tab reads false. */
  audible: boolean
}

function info(tab: Tab & { id: number }): MediaTabInfo {
  return {
    id: tab.id,
    title: tab.title || tab.url || 'Untitled',
    favIconUrl: tab.favIconUrl,
    url: tab.url,
    muted: tab.mutedInfo?.muted ?? false,
    audible: tab.audible ?? false,
  }
}

/**
 * The tab the media row shows. `previousId` is the tab it showed last: it
 * stays while it is still audible, or while it is silent and no other tab
 * has started playing. A newly audible tab takes over, since it is the most
 * recent sound. A closed tab drops out, and with no audible tab left the row
 * is empty.
 */
export function pickMediaTab(
  tabs: readonly Tab[],
  previousId: number | undefined,
): MediaTabInfo | null {
  const withId = tabs.filter(
    (tab): tab is Tab & { id: number } => typeof tab.id === 'number',
  )
  const previous = withId.find((tab) => tab.id === previousId)
  if (previous?.audible) return info(previous)
  const audible = withId.find((tab) => tab.audible)
  if (audible) return info(audible)
  return previous ? info(previous) : null
}

/**
 * Plays or pauses the page's media, in every frame (players often sit in an
 * embed). If anything is playing, everything pauses; otherwise the element
 * that played last resumes, so a page with several clips does not start them
 * all. Returns whether the page now plays, or null when it has no media or
 * cannot be scripted (a chrome:// page, the web store).
 */
export async function togglePlayPause(tabId: number): Promise<boolean | null> {
  try {
    const frames = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => {
        const media = Array.from(
          document.querySelectorAll<HTMLMediaElement>('audio, video'),
        )
        return {
          count: media.length,
          playing: media.some((el) => !el.paused && !el.ended),
        }
      },
    })
    const found = frames.filter((frame) => (frame.result?.count ?? 0) > 0)
    if (found.length === 0) return null
    const play = !found.some((frame) => frame.result?.playing)
    // Pausing reaches every frame; resuming only the first frame with media,
    // so two embeds on one page do not play over each other.
    const targets = play ? found.slice(0, 1) : found
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: targets.map((frame) => frame.frameId) },
      args: [play],
      func: (shouldPlay: boolean) => {
        const media = Array.from(
          document.querySelectorAll<HTMLMediaElement>('audio, video'),
        )
        if (!shouldPlay) {
          for (const el of media) el.pause()
          return
        }
        const resume =
          media.find((el) => el.currentTime > 0 && !el.ended) ?? media[0]
        void resume?.play().catch(() => {})
      },
    })
    return play
  } catch {
    return null
  }
}

export async function setTabMuted(
  tabId: number,
  muted: boolean,
): Promise<boolean> {
  try {
    await chrome.tabs.update(tabId, { muted })
    return true
  } catch {
    return false
  }
}

/**
 * Brings the tab forward. Activating a tab of another space makes its window
 * switch to that space (the spaces background follows tab activation).
 */
export async function activateMediaTab(tabId: number): Promise<boolean> {
  try {
    const tab = await chrome.tabs.get(tabId)
    await chrome.tabs.update(tabId, { active: true })
    await chrome.windows.update(tab.windowId, { focused: true })
    return true
  } catch {
    return false
  }
}
