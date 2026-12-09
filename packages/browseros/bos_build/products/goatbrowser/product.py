#!/usr/bin/env python3
"""GoatBrowser — this fork's own browser, installable beside BrowserOS neo.

GoatBrowser is a member of the neo family: Chromium builds it with
browseros_product="goatbrowser", which keeps every BrowserClaw behaviour (claw
server, neo extension, onboarding) and swaps only the identity: name, icons,
install folder, user data, registry keys and default ports. It never pulls
upstream browser, server or extension updates.
"""

from ...core.products import GOATBROWSER_EXTENSION_ID, ProductDescriptor

GOATBROWSER_REPO_URL = "https://github.com/yusupsupriyadi/BrowserOS"

GOATBROWSER_PRODUCT = ProductDescriptor.define(
    id="goatbrowser",
    display_name="GoatBrowser",
    windows_installer_guid="{94DFFCB1-A9D7-4E65-B713-8AFFFB93D31F}",
    summary="A calm browser for working with agents",
    description="GoatBrowser is a Chromium-based browser for agent workflows.",
    mac_bundle_domain="com.goatbrowser",
    company="GoatBrowser",
    homepage_url=f"{GOATBROWSER_REPO_URL}/",
    support_url=f"{GOATBROWSER_REPO_URL}/",
    bugtracker_url=f"{GOATBROWSER_REPO_URL}/issues",
    # Only its own build of the neo app: the bug reporter is signed with an
    # upstream key and reports to upstream BrowserOS.
    required_extensions=((GOATBROWSER_EXTENSION_ID, "GoatBrowser app"),),
    # The claw server bundle is shared with BrowserOS neo; see
    # products/browserclaw/product.py for its layout.
    server_bundle_ids=("browserclaw-server",),
)
