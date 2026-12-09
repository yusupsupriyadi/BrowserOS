# GoatBrowser Arc stages 2-5: command bar, Peek, link rules, space colours

## Summary

Stages 2-5 of the Arc features (plan design/goatbrowser/arc-stages2-5-plan.md): a command bar
on Ctrl+T, Ctrl+Shift+C copies the URL, Peek windows, a quick-link window and link rules for
links opened from other apps, and a window colour per space (light and dark). It needs both
claw-app 0.2.74 and one Chromium rebuild.

## Changes

- `apps/claw-app/modules/command-bar/*`, `entrypoints/commandbar/*`: ranked results, actions,
  bubble page; Enter runs the typed text when the results are stale.
- `modules/spaces/spaces.theme.ts`, `components/spaces/space-color-items.tsx`: 7 space colours
  painted on each window via `browserOS.setWindowAccent`.
- `modules/peek/*`, `entrypoints/peek.content.ts`: Peek popup with Open as tab / Close / Esc.
- `modules/link-rules/*`, `screens/settings/LinkRulesSettings.tsx`: host -> space rules synced to
  the `browseros.goat.link_rules` pref.
- `spaces.background.ts`, `spaces.storage.ts`: popups stay out of spaces; each window keeps its
  own space; activating a tab switches to its space (GoatBrowser only).
- `chromium_patches/chrome/browser/ui/goat/*` (new): command bar popup, search-or-navigate,
  window accent, external URL routing (rule -> space group, else quick-link popup).
- `chromium_patches/.../browser_actions.cc`, `accelerator_table.cc`, `startup_browser_creator_impl.cc`,
  `browser_widget.*`, `ui/color/color_provider_key.h`, `chrome_color_mixers.cc`, browserOS API,
  prefs, histograms.

## Decisions

- Ctrl+T hooks the `kActionNewTab` action, not the command controller switch (never reached).
- Window colour is a new `ColorProviderKey::goat_window_accent`; `SetUserColorOverride` tinted
  every window because GoatBrowser seeds `user_color`.
- Window backdrop not shipped: needs a translucent browser widget; pref registered only.

## Verification

- claw-app suite via `bun run --filter @browseros/claw-app test`: pass; typecheck and Biome clean
  on touched files.
- New build smoke (fresh profile, CDP 9333): frame #EEECE5 -> #D9DDDE with sky, #DFD9DA with plum,
  #2B242C plum in dark mode; Ctrl+T opens the bar focused, Esc leaves no tab; Ctrl+Shift+C copies
  `https://example.org/`, no DevTools; `setWindowAccent` on a closed window returns false, bad
  colour errors, no crash; rule `example.net -> Work` opened `www.example.net/a` in a new Work
  group, switched the window to Work and collapsed Personal.
- Release build from `63dee36bf` (pipeline 15m 7s) installed: installed `chrome.dll` hash equals
  the build's; `external_version` 0.2.74.0; a scratch profile on the installed app gets
  `Extensions\...\0.2.74.0_0`.

## Limitations

- Content scripts (Peek) do not reach tabs loaded before the app was installed.
- A fresh profile without `--no-first-run` shows onboarding on handoff.
- Deferred review minors: Peek worker does not check the sender window; Open as tab is a no-op
  once the source window closed; Peek content script queries the worker on every load (also in
  neo); rule/backdrop pref names defined twice; rules made before any space exists; IDN hosts not
  punycoded; no tests for peek/link-rules workers and native rule helpers.

## Follow-up

- Window backdrop (translucent widget), toggle-sidebar action, move-to-space in quick-link.
