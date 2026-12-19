# GoatBrowser: purple goat theme, Arc stage 6, auto picture-in-picture

## Summary

Replaces the moss theme with the purple goat mark and lavender neutrals, adds the stage 6 Arc
features (sidebar media controls, Copy space as Markdown, Show space name, auto PiP on tab
switch), hardens link rules and Peek, and ships claw-app 0.2.76 in a GoatBrowser rebuild.

## Changes

- `packages/shared/src/constants/goat-mark.ts`: one source for the mark paths (moved from
  claw-app); `GoatMark`, `NeoMark`, the onboarding demo and `goatbrowser_icons.py` read it.
- claw-app and claw-onboard `styles.css`, takeover bar, Peek bar: lavender palette, flat
  primary `#4A35B8`; gradient `#4A35B8`→`#8466FA` only on the tile.
- `resources/goatbrowser/icons/`: regenerated; `chrome_color_mixers.cc`: lavender frame.
- `link-rules.model.ts`: hosts stored as punycode, shown in Unicode; prefs in
  `goatbrowser-prefs.ts`. `peek.background.ts`: "Open as tab" falls back to the last focused
  window, else one new window (no duplicate tab).
- `MediaControls.tsx`, `spaces.media.ts`: sidebar row for the last audible tab.
- `spaces.markdown.ts`: space menu and command bar copy the space as Markdown.
- `sidebar-settings.ts`, `ShowSpaceNameSetting.tsx`, `SpaceSection.tsx`: name switch; with the
  name hidden the space menu sits on the divider.
- `chrome_feature_list_creator.cc` (+ BUILD.gn): GoatBrowser enables
  `BrowserInitiatedAutomaticPictureInPicture`; `auto_picture_in_picture_tab_helper.cc` skips the
  media engagement check. `AutoPipSetting.tsx` links to the site setting.
- `sidepanel/main.tsx`: mounts `ToastHost` (sidebar toasts were never shown).

## Decisions

- The PiP site setting (ask once per site, block) stays in force; only engagement is bypassed.
  Command line and chrome://flags still override the feature.
- Unpushed commits were regrouped into one commit per change before the push.

## Verification

- `bun run typecheck` (all packages) pass; biome on changed files clean; fallow flags none of
  them; claw-app `bun run test` 757 pass, 0 fail.
- CDP on the new out build, fresh profile: window chrome 60 px (installed build 66); extension
  0.2.76.0; video enters PiP on tab switch with default settings (installed build: no PiP);
  media row Pause/Play/Mute/Go to all act on the tab; Show space name off hides the heading
  and keeps the menu; Markdown copy text correct; `bücher.de` stored `xn--bcher-kva.de`,
  shown `bücher.de`; "Open site settings" opens the PiP settings page.

## Limitations

- Peek "Open as tab" fallback verified by unit tests only, not live.
- A PiP window opened by a tab switch does not close when CDP re-activates the tab; not
  checked with a real click.
- Command bar copy gives no toast (the bar closes after running).
- FigCraft file changes are unsaved until the owner presses Ctrl+S.

## Follow-up

- none
