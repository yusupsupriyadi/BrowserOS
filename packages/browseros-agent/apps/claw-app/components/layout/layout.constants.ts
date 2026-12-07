/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * The reading column every page is centred in (design pages 08 and 09): 720px
 * for lists, forms and settings. Task detail and its replay take the wide
 * column, which fits the replay player beside the step list.
 */
export const PAGE_MAX_WIDTH = 720
export const PAGE_WIDE_MAX_WIDTH = 960

/** The page enter transition, matching the design prototype. */
export const PAGE_ENTER_DURATION_S = 0.22
export const PAGE_ENTER_OFFSET_PX = 8
export const PAGE_ENTER_EASE = [0.2, 0.7, 0.3, 1] as const
