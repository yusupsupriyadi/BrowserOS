# Arc features compared with GoatBrowser

Source: the Arc for Windows build installed on the owner's machine (1.135.0.285), read on
2026-12-09 from its open window, its feature module names, and the UI strings in `Arc.dll`.
Nothing in Arc was clicked or changed. The goal is to bring the useful behaviour to
GoatBrowser under its own look, not to copy Arc's name, art or styling.

Status: **has** = GoatBrowser already does it; **part** = partly; **no** = missing.

## Sidebar and tabs

| Arc feature | What it does | GoatBrowser |
| --- | --- | --- |
| Spaces | Separate tab sets, switched from icons in the sidebar footer | has (tab groups per space) |
| Favorites grid | Icon tiles above the space | has |
| Pinned tabs and folders | Pinned section above a divider; nested folders | has |
| Today tabs | Unpinned tabs below the divider, with New Tab | has |
| Archive | Closed tabs kept in a list | has |
| Auto-archive | Archives unpinned tabs idle for 12 h, 24 h, 7 days, 30 days or never | no |
| Back to pinned URL | A pinned tab that wandered can be reset to its pinned URL; replace the pinned URL | part (rename only) |
| Rename tab | Rename any tab in the sidebar | part (pinned only) |
| Folder actions | Expand or collapse all, new folder from selection, copy all links (plain or Markdown) | part |
| Turn space into folder and back | Convert between a space and a folder | no |
| Space header toggle | Hide or show the space name row | no |
| Mute or unmute all tabs | One action for every tab | no |
| Duplicate tab | From the sidebar | no |
| Collapse or hide sidebar | Ctrl+S; flies out on hover when hidden | has |
| Sidebar previews | Hover a pinned Gmail or Calendar tab to preview it | no |
| Top Apps tray | A tray of app shortcuts | no |
| Live Folders | A folder that fills itself, e.g. your GitHub pull requests | no |

## Windows and views

| Arc feature | What it does | GoatBrowser |
| --- | --- | --- |
| Split view | Up to four panes; add left, right, top or bottom; flip; separate | part (Chromium's two-pane split) |
| Peek | Links to other sites open in a floating preview over the page | no |
| Little Arc | A small window for a quick link, promotable to a full tab | no |
| Picture in picture | Video pops out when you switch tabs | part (manual only) |
| Media controls | Play and pause audio from the sidebar | no |
| Window backdrop | Mica or Acrylic behind the sidebar | no |

## Command and navigation

| Arc feature | What it does | GoatBrowser |
| --- | --- | --- |
| Command bar | One box for URLs, open tabs, history and actions ("new folder", "mute all", "focus space") | part (omnibox only) |
| Copy URL | Button and Ctrl+Shift+C | no |
| Air Traffic Control | Rules that send links from a site to a chosen space | no |
| Site controls | Per-site panel: content blocking, pop-ups, developer mode, clear cache and cookies | part (Chromium site settings) |

## Identity and data

| Arc feature | What it does | GoatBrowser |
| --- | --- | --- |
| Space themes | Colour or gradient per space | no |
| Space icons | Emoji or icon per space | has |
| Profiles per space | A space can use its own login profile | no |
| Import | From other browsers | has (Chromium import) |
| Export spaces | Spaces and tabs as Markdown | no |
| Sync | End-to-end encrypted sync of the sidebar | no |

## Creation and AI

| Arc feature | What it does | GoatBrowser |
| --- | --- | --- |
| Boosts | Per-site CSS or JS tweaks | no |
| Notes and Easels | Notes and canvases kept in the sidebar | no |
| Capture | Screenshot a region into an easel | no |
| Arc Max: Ask on Page | Ask an AI about the current page | part (neo agent stack) |
| Arc Max: 5-second previews | AI summary when hovering a link | no |
| Arc Max: Tidy Tabs, Tidy Downloads | AI groups tabs and renames downloads | no |
