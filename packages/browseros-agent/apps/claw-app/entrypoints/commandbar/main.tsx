/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * GoatBrowser's command bar (Arc's Ctrl+T). The browser shows this page in a
 * bubble under the address; closing the page closes the bubble.
 */
import '@fontsource-variable/schibsted-grotesk'

import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CommandBar } from '@/components/command-bar/CommandBar'
import { ThemeProvider } from '@/components/theme-provider'
import { queryClient } from '@/modules/api/queryClient'
import '../newtab/styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')
createRoot(root).render(
  <StrictMode>
    {/* ThemeProvider reads the saved theme through react-query. */}
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <CommandBar />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
)
