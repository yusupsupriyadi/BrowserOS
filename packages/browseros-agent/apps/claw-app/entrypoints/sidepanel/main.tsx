/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The Spaces sidebar, opened in the browser's side panel by the toolbar
 * button. It shares the new tab page's fonts, tokens and theme.
 */
import '@fontsource-variable/schibsted-grotesk'

import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { SpacesSidebar } from '@/components/spaces/SpacesSidebar'
import { ThemeProvider } from '@/components/theme-provider'
import { TooltipProvider } from '@/components/ui/tooltip'
import { queryClient } from '@/modules/api/queryClient'
import { ToastHost } from '@/modules/toast/ToastHost'
import '../newtab/styles.css'

async function start() {
  // Served as a plain page in development (no extension APIs), the sidebar
  // runs against a pretend browser so it can be previewed and tried.
  if (import.meta.env.MODE === 'development' && !globalThis.chrome?.tabs) {
    const { installPreviewChrome } = await import('./preview-chrome')
    installPreviewChrome()
  }
  const root = document.getElementById('root')
  if (!root) throw new Error('Root element not found')
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delay={0}>
          <ThemeProvider>
            <SpacesSidebar />
            <ToastHost />
          </ThemeProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}

void start()
