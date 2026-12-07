# Redesign the BrowserOS neo extension UI as GoatBrowser

## Summary

The claw-app pages (new tab extension) and claw-onboard now follow `design/goatbrowser/goatbrowser-ui.figcraft` (pages 07 and 08, minimal Arc-like window): moss and stone tokens, a top text nav instead of the sidebar, plain titled sections with rows instead of cards, the Orbit panah mark, and the GoatBrowser name in user-visible copy. Upstream's ultrafast meter, savings card and ultrafast lines are removed, as CLAUDE.md lists them as monetization.

## Changes

- `apps/claw-app/entrypoints/newtab/styles.css`: light and dark tokens from the design's variable export; Diagnostics overrides scoped to `.goat-diagnostics`.
- `apps/claw-app/components/layout/*`: `AppNav` (Home, Skills, Agents, History, Settings) replaces `AppSidebar`; `Page` 720/960 columns; `PageHeader`, `SectionHeading`, `StateNote`, `text-link`.
- `apps/claw-app/components/brand/*`: `GoatMark` and shared mark paths; extension icons re-exported from FigCraft; `browserclaw.svg` removed.
- Screens: Home, History, Skills, Skill detail, Connected agents, Settings, Diagnostics, Task detail and replay player restyled to the design; task rows, status words with icons, takeover bar (light and dark, phone width).
- Buttons, switch, tabs, select, input: design variants (secondary is the moss tint, outline is neutral).
- `apps/claw-app/wxt.config.ts`, `newtab/index.html`: name and title GoatBrowser (extension id and update URL unchanged).
- `apps/claw-onboard/*`: restyled onboarding chat and demo (subagent), icons replaced.

## Decisions

- Primary hover uses accent-ink and focus is a solid 2px outline: the design's 80% primary (4.0:1) and 50% halo (2.2:1) fail AA.
- Technical ids stay (`browseros-neo` MCP name, `neo-` skill prefix, extension key) so agents and the pinned server keep working.

## Verification

- `tsc --noEmit` (claw-app, claw-onboard): pass. `biome check` on changed files: clean.
- `bun scripts/run-bun-test.ts ./apps/claw-app ./contracts/extension-updates`: 80 files, 0 fail. claw-onboard: all pass except `tests/build.test.ts` (no `zip` on this machine).
- `bun run build:chromium` with `verify-chromium-build.ts` (claw-onboard): pass.
- Smoke test in BrowserOS Neo (Dev profile) against a sandboxed debug claw-server on a copied database: Home, History, Agents, Settings, Task detail (with and without recording), takeover bar harness at 1280 and 360 px, light and dark.

## Limitations

- Fonts in the takeover bar and onboarding fall back to system fonts (shadow root and the Chromium resource contract cannot load Schibsted Grotesk).
- The browser itself (Chromium branding, window chrome, vertical tabs) is not rebuilt; that needs a Chromium build.

## Follow-up

- Spaces (Arc-like) for the window's tabs.
