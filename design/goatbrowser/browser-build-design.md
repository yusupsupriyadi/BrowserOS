# GoatBrowser as its own browser app

## Intent

The owner wants GoatBrowser to be the browser itself, not only the redesigned extension:
its own name, icon, install folder and profile, installable next to BrowserOS neo without
touching it, and a window that follows `goatbrowser-ui.figcraft` (page 07).

## Goals

- A third product, `goatbrowser`, built from this fork's public Chromium 155 patch stack.
- Separate identity on Windows: `GoatBrowser.exe` install under `%LOCALAPPDATA%\GoatBrowser`,
  own user data, registry keys, app GUIDs, URL scheme, toast/elevator CLSIDs and sandbox SID.
- Runs side by side with the installed BrowserOS neo: own default ports, no shared singleton.
- Ships this fork's code: the GoatBrowser claw-app and the de-monetized claw-server, built
  from source.
- Window design from FigCraft page 07, delivered in phases (below).

## Non-goals and anti-goals

- Never replace, update or reconfigure the installed BrowserOS neo or its profiles.
- Never pull upstream builds: browser updates (WinSparkle), server OTA and extension update
  feeds are off for GoatBrowser, so it cannot turn back into a monetized BrowserOS build.
- Never rewrite agent MCP configs or shared skills while BrowserOS neo is the owner's agent
  browser: GoatBrowser's server keeps harness provisioning read-only by default.
- No code signing, upload or release workflow: this is a local build for the owner.

## Constraints

- Public patches target Chromium `155.0.8059.26` (`CHROMIUM_VERSION`, `BASE_COMMIT`);
  upstream releases use a private 158 package, so the release floor policy must allow 155
  for this fork.
- Windows host: VS 2022 Community with Desktop C++, ATL and **MFC** (MFC still missing),
  Windows SDK 10.0.26100, ~96 GB free on C:. Checkout is shallow, symbols off.
- 12 threads / 31 GB RAM: no ThinLTO (`is_official_build=false`) to keep the first build to
  hours and the link within memory.

## Approaches considered

1. **New product in the neo family (chosen).** `browseros_product = "goatbrowser"` sets a new
   `browseros_product_goatbrowser` flag and keeps `browseros_product_browserclaw` true, so
   every existing neo behaviour (claw server, neo extension, onboarding) applies unchanged.
   Only identity spots branch on the goat flag. Smallest patch, separate install.
2. Rebrand the browserclaw product in place: one less product, but every build would
   collide with the installed neo (same GUIDs, folders, singleton). Rejected.
3. Fork the whole product tree (copy every `BROWSERCLAW` branch): full control, but ~34
   patched files double and drift on every upstream sync. Rejected.

## Design (phase A: separate, installable GoatBrowser)

- `bos_build/products/goatbrowser/product.py`: display name GoatBrowser, own installer GUID,
  Windows AppUserModelID `GoatBrowser.GoatBrowser`, reuses the `browserclaw-server` bundle.
- `chromium_files/products/goatbrowser/`: BRANDING (GoatBrowser names), updater and
  enterprise companion branding.
- `resources/goatbrowser/icons/`: every icon the browserclaw product ships, regenerated from
  the chosen Orbit arrow mark (`components/brand/goat-mark-paths.ts`) on the moss tile.
- Chromium patches:
  - `buildflags.gni` / buildflag header: accept `goatbrowser`; product dir `GoatBrowser`;
    runtime product override off.
  - `chromium_install_modes.h`: goat install identity (path, app id, ProgIDs `GoatHTML` /
    `GoatPDF`, scheme `goatbrowser`, new GUIDs/CLSIDs, unique sandbox SID suffix).
  - `browseros_server_prefs.h`: ports CDP 9120, proxy 9020/9021, server 9220.
  - server config: write `harness_read_only: true` into the sidecar for goat; server OTA and
    extension update feeds disabled for goat.
  - `browseros_prefs.cc`: default theme seed moss `#3F6B3A` for goat (BrowserOS keeps grey).
- `claw-server`: new sidecar flag `harness_read_only` (defaults to dev mode as today), and
  GoatBrowser's extension origin trusted next to neo's.
- The app extension: upstream signs claw-app with a private key this fork does not have, so
  GoatBrowser signs the same build with its own key (kept outside the repo) and gets its own
  extension ID `bnmlkdgadhlnficokjebikdaaobpekpo`; `kBrowserClawExtensionId` follows it in
  goat builds. Chromium replaces the manifest `key` with the CRX key on install.
- No bug reporter (upstream-signed, reports upstream) and no native metrics in GoatBrowser.
- Build: release preset, product goatbrowser, resource mode source, no sign/upload,
  `is_official_build=false`, `enable_winsparkle=false`.

## Phase B (after A runs): the FigCraft window

Page in a rounded card (radius 10, inset from the frame), Spaces and favourites in the native
vertical tab strip, toolbar and colours per the design. Each needs Chromium views code verified
on a real build, so they land one at a time.

- Done: the page card. `BrowserViewTabbedLayoutImpl::CalculateProposedLayout` insets the
  contents 8 px left, right and bottom, shows the main background behind it, and rounds the
  contents container to 10 px. Skipped in fullscreen, in glass mode, and while the side panel's
  shadow box already pads the page. Only in `BROWSEROS_PRODUCT_GOATBROWSER` builds.
- Done: the window. A goat-only colour mixer sets the stone frame and toolbar, the card and
  text colours (light mode only). The toolbar keeps back, forward, reload, the address and
  extensions; Home, split (unless a tab is split), avatar and the app menu button are hidden,
  and the app menu opens from the logo at the top of the tab strip. At rest the address is
  centered text with no icons; focus brings the full omnibox back.
- Done: Spaces in the native tab strip. The strip header holds the logo and the collapse
  toggle; the native rows are hidden and `GoatSpacesStripView` hosts claw-app's
  `sidepanel.html?host=strip` through an extension side panel host. The strip draws no
  trailing outline at rest. Collapsed, the strip shrinks to its header (logo and toggle in one
  row, 76 px) at the start of the toolbar row and the page card takes the full width; hovering
  the header still flies the full strip out over the page.
- Open: the toolbar is about 50 px tall rather than 40, and the design's side panel button is
  not shown.

## Left to the builder

Exact GUID values, icon rendering pipeline, and how bos_build selects the goat GN overrides
(profile file or `--gn-arg`).
