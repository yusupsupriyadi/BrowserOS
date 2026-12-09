diff --git a/chrome/browser/ui/goat/goat_browser.h b/chrome/browser/ui/goat/goat_browser.h
new file mode 100644
index 0000000000000000000000000000000000000000..156698955fc012d8c1d6f09f98086587221b116e
--- /dev/null
+++ b/chrome/browser/ui/goat/goat_browser.h
@@ -0,0 +1,94 @@
+// Copyright 2026 BrowserOS. All rights reserved.
+// Use of this source code is governed by a BSD-style license that can be
+// found in the LICENSE file.
+
+#ifndef CHROME_BROWSER_UI_GOAT_GOAT_BROWSER_H_
+#define CHROME_BROWSER_UI_GOAT_GOAT_BROWSER_H_
+
+#include <optional>
+#include <string>
+#include <vector>
+
+#include "third_party/skia/include/core/SkColor.h"
+
+class BrowserWindowInterface;
+class GURL;
+class Profile;
+
+namespace content {
+class WebContents;
+}  // namespace content
+
+namespace views {
+class Widget;
+}  // namespace views
+
+// GoatBrowser's Arc-style behaviour that needs the browser itself. The
+// GoatBrowser app (claw-app) drives most of it through chrome.browserOS; this
+// is the native half: the command bar bubble, per-window accent colours, and
+// routing links that arrive from other apps.
+namespace goat {
+
+// Pref holding Air Traffic Control rules as JSON, [{"host": "...",
+// "space": "<tab group title>"}], written by the GoatBrowser app.
+inline constexpr char kLinkRulesPref[] = "browseros.goat.link_rules";
+// Pref for the window backdrop switch in GoatBrowser's settings.
+inline constexpr char kBackdropPref[] = "browseros.goat.backdrop";
+// Switch GoatBrowser adds to its own command line when this run uses the
+// window backdrop. ui/views reads it to keep a translucent browser window
+// resizable, so the literal is repeated there.
+inline constexpr char kBackdropSwitch[] = "goat-window-backdrop";
+
+// Shows the GoatBrowser app's command bar page in a bubble under the address
+// of a normal window. Returns false (so callers fall back to a new tab) when
+// the window is not a normal one or the app is not installed and enabled.
+bool ShowCommandBar(BrowserWindowInterface* browser);
+
+// Opens `text` as the omnibox would (address or search) in a new foreground
+// tab of `browser`. Returns the new tab's contents, or null.
+content::WebContents* SearchOrNavigate(BrowserWindowInterface* browser,
+                                       const std::string& text);
+
+// Tints a window's frame with `color`, or clears the tint. Returns false when
+// the window has no view yet.
+bool SetWindowAccent(BrowserWindowInterface* browser,
+                     std::optional<SkColor> color);
+
+// Whether this run's normal windows show the Windows 11 backdrop (Mica)
+// through their frame. Read once from the first profile's pref, so turning
+// the switch on or off takes effect after a restart. Always false before
+// Windows 11 22H2.
+bool BackdropEnabledForSession(Profile* profile);
+
+// Whether `widget` is a translucent window made for the backdrop.
+bool IsBackdropWindow(const views::Widget* widget);
+
+// Gives a translucent browser window the Mica backdrop in its light or dark
+// variant. Does nothing for an opaque window.
+void ApplyWindowBackdrop(views::Widget* widget, bool dark);
+
+// Collapses or expands the vertical tab strip (GoatBrowser's sidebar) of a
+// normal window. Returns false for other windows.
+bool ToggleSidebar(BrowserWindowInterface* browser);
+
+// Windows opened for links from other apps (Arc's Little Arc), by extension
+// window id. Ids of closed windows may linger; callers check they exist.
+void MarkQuickLinkWindow(int window_id);
+std::vector<int> QuickLinkWindowIds();
+
+// Handles URLs handed to a running GoatBrowser by another app: a URL whose
+// host matches a link rule opens in the last normal window, inside the group
+// of the rule's space; any other URL opens in a quick-link window. Returns
+// false when it did nothing, so the regular startup path runs.
+bool OpenExternalUrls(Profile* profile, const std::vector<GURL>& urls);
+
+// The host a link rule is written for: lower case, no scheme, no "www.", no
+// path. Empty for input that names no host.
+std::string NormalizeRuleHost(const std::string& input);
+
+// Whether `host` is `rule_host` or one of its subdomains.
+bool HostMatchesRule(const std::string& host, const std::string& rule_host);
+
+}  // namespace goat
+
+#endif  // CHROME_BROWSER_UI_GOAT_GOAT_BROWSER_H_
