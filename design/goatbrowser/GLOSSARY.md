# GoatBrowser

GoatBrowser is the fork's own browser: the neo stack under its own identity, with a Spaces
sidebar and link handling modelled on how Arc behaves.

## Spaces

**Space**:
A named set of tabs, **Pins** and folders with its own icon and **Window colour**; each window
shows one Space at a time.
_Avoid_: workspace, tab group (how a Space is stored, not what it is)

**Favorite**:
A site in the grid at the top of the sidebar, the same in every **Space**.
_Avoid_: bookmark, shortcut

**Today tab**:
An open tab in a **Space** that did not come from a **Pin**.
_Avoid_: loose tab, unpinned tab

**Window colour**:
The colour a window takes from the **Space** it shows.
_Avoid_: accent, theme, tint

## Pins

**Pin**:
A saved page in the pinned section of a **Space**, kept whether or not it is open.
_Avoid_: pinned item, pinned entry, saved tab

**Pinned tab**:
An open tab that was opened from a **Pin** and stays shown under it.
_Avoid_: Chromium's pinned tab (the small tab at the left of the tab strip), which GoatBrowser does not use

**Wandered**:
The state of a **Pinned tab** whose page is no longer its **Pin**'s address.
_Avoid_: drifted, navigated away

## Archive

**Archive**:
The list of tabs closed inside a **Space**, by hand or by **Auto-archive**, kept so they can be
opened again.
_Avoid_: history, closed tabs, trash

**Auto-archive**:
The automatic closing of a **Today tab** that has gone unused for longer than the chosen limit.
_Avoid_: auto-close, tab cleanup

## Link windows

**Peek**:
A floating preview window for a link to another site, clicked inside the browser from a
**Pinned tab** or with Shift held.
_Avoid_: preview popup, Little Arc

**Quick-link window**:
A window of the same kind as **Peek**, used only for a link that arrives from another app and
matches no **Link rule**.
_Avoid_: Little Arc, external link popup

**Link rule**:
A rule that sends links from a host, arriving from another app, into a chosen **Space**.
_Avoid_: Air Traffic Control, routing rule, redirect

Peek and Quick-link window are told apart by where the link came from, not by how they look.
