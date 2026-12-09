# GoatBrowser: collapsed sidebar header and no strip outline

## Summary

Removed the vertical line between the sidebar and the toolbar, and made the collapsed sidebar
match the design's closed window: the logo and toggle sit in one row at the start of the
toolbar, and the page uses the full width instead of leaving an empty 56 px column.

## Changes

- `chromium_patches/.../layout/browser_view_tabbed_layout_impl.cc`: goat draws the strip's
  trailing outline and corner arcs only during the hover fly-out; when collapsed the top
  container starts after the header, the page is not inset, and the strip at rest is only as
  tall as the toolbar row.
- `chromium_patches/.../vertical_tab_strip_region_view.h/.cc`: collapsed width 76 px for goat;
  Spaces visibility follows the strip width in `Layout()`, so it also shows in the fly-out.
- `chromium_patches/.../vertical_tab_strip_top_container.cc`: goat never stacks the header
  buttons; collapsed or open they stay in one row.
- `design/goatbrowser/browser-build-design.md`: Phase B notes updated.

## Verification

- `ninja -C out/Default_goatbrowser_x64 chrome`: builds clean.
- Test profiles launched collapsed and open: screenshots show no outline, no stray arcs,
  header in one row, page full width when collapsed.
- Patches regenerated with reverse-check ok.

## Limitations

- Hover fly-out and toggling collapse at runtime were not exercised (needs real mouse input).
