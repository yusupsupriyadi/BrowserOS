/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * ultrafast: what ultrafast has done here (time and tokens saved).
 */

import type { PlanSavings } from '@browseros/claw-api'
import { createQuery } from 'react-query-kit'
import { apiClient } from './client'

/** Pass `skipToken` as the variables until Home is ready to show it. */
export const usePlanSavings = createQuery<PlanSavings, void>({
  queryKey: ['api', 'plan-savings'],
  fetcher: async () => (await apiClient()).getPlanSavings(),
})
