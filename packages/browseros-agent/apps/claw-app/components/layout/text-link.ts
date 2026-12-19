/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The design's quiet action (text style GoatBrowser/Small in accent-ink, as in
 * "Get Claude" or "Set it up by hand"): a link or button that reads as a word,
 * underlines on hover, and shows the violet ring on keyboard focus.
 */
export const TEXT_LINK_CLASS =
  'inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-sm text-[13px] text-accent-ink leading-5 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-50'
