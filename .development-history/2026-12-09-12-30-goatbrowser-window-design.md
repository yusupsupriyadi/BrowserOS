# Make the GoatBrowser window match the FigCraft design and drop BrowserOS naming

## Summary

GoatBrowser only had the page card from FigCraft page 07. This change builds the rest of that window: warm stone colours, a slim toolbar with the address shown as a title, the app menu on the logo, and the Spaces sidebar as the tab list in the native vertical strip. Visible "BrowserOS" names and BrowserOS docs links are replaced in the browser, app and server.

## Changes

- `chromium_patches/chrome/browser/ui/color/`: goat-only light colour mixer (frame and toolbar #EFECE5, card #FFFDF9, ink #2B2A27, muted #686358, hover #E7E3DA).
- `chromium_patches/chrome/browser/ui/views/toolbar/`, `.../location_bar/`, `.../omnibox/`, `.../frame/app_menu_button.cc`: Home, split, avatar and app menu buttons hidden, including the WebUI toolbar's. The split button still shows while a tab is split. The address is centered text with no icons until focused, and the placeholder reads "GoatBrowser". The app menu anchors to the logo, opens top left, and no longer CHECKs for the fallback anchor during startup.
- `chromium_patches/.../tabs/vertical/`, `.../frame/vertical_tab_strip_region_view.*`, new `.../frame/goat_spaces_strip_view.*`: logo button and toggle in the strip header. The native rows are hidden; the claw-app sidebar page is hosted through an extension side panel host.
- `chromium_patches/.../resources/settings/about_page/`: product name instead of "BrowserOS"; Help opens the fork's repository.
- `bos_build/steps/resources/string_replaces.py`: also brands `components_chromium_strings.grd`, keeping the Chromium credit link.
- `apps/claw-app`: sidebar refreshes on a timer, not an animation frame. The toolbar action opens no second side panel copy in GoatBrowser. Grid gap is 8 px. Docs links point to the fork. Version is 0.2.72 so installed profiles take the new bundle.
- `apps/claw-server`, `resources/skills/browserclaw`: agent-facing text says GoatBrowser; MCP and skill ids (`browseros-neo`) and the legacy entry name are unchanged.

## Verification

- `cargo test -p claw-server`: all pass except the 4 known Windows `dev_mode_provisioning` tests. claw-app: 82 files, 0 fail; tsc and biome clean. bos_build `string_replaces_test.py`: 8 passed.
- The built browser was run with a temporary profile and checked against page 07. Screenshots: header, toolbar, sidebar rows and footer, page card, tab title "GoatBrowser".

## Limitations

- The logo menu and address focus were not clicked through: test input could not be kept on the test window.
- The toolbar is about 50 px, not 40 px, and the design's side panel button is not shown.
- The Claude Desktop connector (.mcpb) still downloads from upstream and is named "BrowserOS neo" inside Claude.
