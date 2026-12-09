# Build GoatBrowser as its own Chromium browser

## Summary

`bos_build` gains a third product, `goatbrowser`: the neo stack under its own name, icons, install dir, GUIDs, ports and extension key, installable beside BrowserOS neo. The first full Windows build (Chromium 155.0.8059.26) installs to `%LOCALAPPDATA%\GoatBrowser`, and the page now sits in a rounded card as in the FigCraft window design.

## Changes

- `packages/browseros/bos_build/`: `goatbrowser` product, its resources, extension spec signed with `GOATBROWSER_KEY`, release naming.
- `packages/browseros/chromium_patches/`: product buildflag, install modes, paths, ports (CDP 9120, proxy 9020, server 9220), no upstream updates or native metrics, extension ID, page card in `browser_view_tabbed_layout_impl.cc`.
- `packages/browseros/chromium_files/products/goatbrowser/`, `resources/goatbrowser/`, `tools/goatbrowser_icons.py`: branding and icons.
- `apps/claw-server`: `harnessReadOnly`, so the goat server never rewrites agents' MCP configs or shared skills; goat extension origin allowed.
- `design/goatbrowser/browser-build-design.md`, `CLAUDE.md`: design and build notes.

## Decisions

- The page card is goat-only and skips fullscreen, glass mode and the side panel shadow box.
- The build runs outside Claude Code: its low-memory reaper killed three earlier runs.

## Verification

- Full build: 274 min; page card rebuild: 10.5 min. Installer exit 0, installed `chrome.dll` hash matches the build.
- Running: CDP 9120 and proxy 9020 from GoatBrowser, server 9220; neo still on 9010/9110; agent MCP configs still point at 9010.
- Screenshots: own name and icon, vertical tabs, GoatBrowser onboarding and new tab, page card inset 8 px with rounded corners.
- `cargo test -p claw-server`: all pass except 4 in `dev_mode_provisioning.rs` (pre-existing: `env_clear()` drops `SystemRoot`, os error 10106). bos_build pytest: no failures beyond those at HEAD.

## Limitations

- The frame is moss-tinted, not the design's warm stone; Spaces are not in the native tab strip yet.
- Unsigned build; Windows only.

## Follow-up

- Frame colour, native Spaces, and the `SystemRoot` fix for the provisioning tests.
