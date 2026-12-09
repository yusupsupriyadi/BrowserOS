diff --git a/chrome/browser/ui/goat/goat_browser.cc b/chrome/browser/ui/goat/goat_browser.cc
new file mode 100644
index 0000000000000000000000000000000000000000..6b986f053034ec731b536d4719f7a7bf5c8bca49
--- /dev/null
+++ b/chrome/browser/ui/goat/goat_browser.cc
@@ -0,0 +1,370 @@
+// Copyright 2026 BrowserOS. All rights reserved.
+// Use of this source code is governed by a BSD-style license that can be
+// found in the LICENSE file.
+
+#include "chrome/browser/ui/goat/goat_browser.h"
+
+#include <string_view>
+#include <utility>
+
+#include "base/command_line.h"
+#include "base/functional/callback_helpers.h"
+#include "base/json/json_reader.h"
+#include "base/no_destructor.h"
+#include "base/strings/string_util.h"
+#include "base/strings/utf_string_conversions.h"
+#include "base/values.h"
+#include "chrome/browser/autocomplete/autocomplete_classifier_factory.h"
+#include "chrome/browser/browseros/core/browseros_constants.h"
+#include "chrome/browser/extensions/extension_view_host.h"
+#include "chrome/browser/extensions/extension_view_host_factory.h"
+#include "chrome/app/chrome_command_ids.h"
+#include "chrome/browser/profiles/profile.h"
+#include "chrome/browser/ui/browser_commands.h"
+#include "chrome/browser/ui/browser_window/public/browser_window_interface.h"
+#include "chrome/browser/ui/browser_window/public/profile_browser_collection.h"
+#include "chrome/browser/ui/extensions/extension_popup_types.h"
+#include "chrome/browser/ui/navigator/browser_navigator.h"
+#include "chrome/browser/ui/navigator/browser_navigator_params.h"
+#include "chrome/browser/ui/tabs/tab_group_model.h"
+#include "chrome/browser/ui/tabs/tab_strip_model.h"
+#include "chrome/browser/ui/views/extensions/extension_popup.h"
+#include "chrome/browser/ui/views/frame/browser_view.h"
+#include "chrome/browser/ui/views/frame/browser_widget.h"
+#include "chrome/browser/ui/views/frame/top_container_view.h"
+#include "chrome/browser/ui/views/location_bar/location_bar_view.h"
+#include "components/omnibox/browser/autocomplete_classifier.h"
+#include "components/omnibox/browser/autocomplete_match.h"
+#include "components/prefs/pref_service.h"
+#include "components/tab_groups/tab_group_visual_data.h"
+#include "components/tabs/public/tab_group.h"
+#include "content/public/browser/child_process_security_policy.h"
+#include "extensions/browser/extension_registry.h"
+#include "extensions/common/extension.h"
+#include "third_party/metrics_proto/omnibox_event.pb.h"
+#include "ui/base/page_transition_types.h"
+#include "ui/base/window_open_disposition.h"
+#include "ui/display/screen.h"
+#include "ui/views/bubble/bubble_border.h"
+#include "ui/views/widget/widget.h"
+#include "url/gurl.h"
+
+#if BUILDFLAG(IS_WIN)
+#include <dwmapi.h>
+
+#include "base/win/windows_version.h"
+#include "ui/base/win/internal_constants.h"
+#include "ui/views/win/hwnd_util.h"
+#endif
+
+namespace goat {
+
+namespace {
+
+// The quick-link window takes this share of the screen's work area, centred,
+// close to the size of Arc's Little Arc.
+constexpr float kQuickLinkScreenShare = 0.7f;
+
+std::vector<int>& QuickLinkIds() {
+  static base::NoDestructor<std::vector<int>> ids;
+  return *ids;
+}
+
+const extensions::Extension* GoatApp(Profile* profile) {
+  return extensions::ExtensionRegistry::Get(profile)
+      ->enabled_extensions()
+      .GetByID(browseros::kBrowserClawExtensionId);
+}
+
+struct LinkRule {
+  std::string host;
+  std::u16string space;
+};
+
+std::vector<LinkRule> ReadRules(Profile* profile) {
+  std::vector<LinkRule> rules;
+  const PrefService::Preference* pref =
+      profile->GetPrefs()->FindPreference(kLinkRulesPref);
+  if (!pref || !pref->GetValue()->is_string()) {
+    return rules;
+  }
+  std::optional<base::Value> parsed =
+      base::JSONReader::Read(pref->GetValue()->GetString(),
+                             base::JSON_PARSE_CHROMIUM_EXTENSIONS);
+  if (!parsed || !parsed->is_list()) {
+    return rules;
+  }
+  for (const base::Value& entry : parsed->GetList()) {
+    if (!entry.is_dict()) {
+      continue;
+    }
+    const std::string* host = entry.GetDict().FindString("host");
+    const std::string* space = entry.GetDict().FindString("space");
+    if (!host || !space || space->empty()) {
+      continue;
+    }
+    std::string normalized = NormalizeRuleHost(*host);
+    if (!normalized.empty()) {
+      rules.push_back({std::move(normalized), base::UTF8ToUTF16(*space)});
+    }
+  }
+  return rules;
+}
+
+void FileIntoSpaceGroup(TabStripModel* tabs,
+                        int index,
+                        const std::u16string& space);
+
+// Opens `url` in a normal window inside the group titled `space`, creating
+// that group when the window has none yet.
+bool OpenInSpace(Profile* profile, const GURL& url,
+                 const std::u16string& space) {
+  BrowserWindowInterface* browser =
+      ProfileBrowserCollection::GetForProfile(profile)->FindTabbedBrowser();
+  if (!browser) {
+    return false;
+  }
+  // Opened in the background and activated only once it is in its group:
+  // the app switches the window to the space of the tab that comes forward,
+  // so the group must be set when that happens.
+  NavigateParams params(browser, url, ui::PAGE_TRANSITION_AUTO_TOPLEVEL);
+  params.disposition = WindowOpenDisposition::NEW_BACKGROUND_TAB;
+  params.window_action = NavigateParams::WindowAction::kShowWindow;
+  Navigate(&params);
+  TabStripModel* tabs = browser->GetTabStripModel();
+  const int index =
+      tabs->GetIndexOfWebContents(params.navigated_or_inserted_contents);
+  if (index == TabStripModel::kNoTab) {
+    return true;
+  }
+  FileIntoSpaceGroup(tabs, index, space);
+  // Grouping can move the tab next to the rest of its group.
+  const int grouped =
+      tabs->GetIndexOfWebContents(params.navigated_or_inserted_contents);
+  if (grouped != TabStripModel::kNoTab) {
+    tabs->ActivateTabAt(grouped);
+  }
+  return true;
+}
+
+void FileIntoSpaceGroup(TabStripModel* tabs,
+                        int index,
+                        const std::u16string& space) {
+  if (!tabs->group_model()) {
+    return;
+  }
+  for (const tab_groups::TabGroupId& id :
+       tabs->group_model()->ListTabGroups()) {
+    const TabGroup* group = tabs->group_model()->GetTabGroup(id);
+    if (group && group->visual_data()->title() == space) {
+      tabs->AddToExistingGroup({index}, id);
+      return;
+    }
+  }
+  // The space has no group in this window yet. The GoatBrowser app knows a
+  // space's group by its title, so a group with that title is the space; once
+  // the tab is active the app shows that space. Green matches the groups
+  // the app makes.
+  const tab_groups::TabGroupId group = tabs->AddToNewGroup({index});
+  tabs->ChangeTabGroupVisuals(
+      group, tab_groups::TabGroupVisualData(
+                 space, tab_groups::TabGroupColorId::kGreen, false));
+}
+
+void OpenQuickLink(Profile* profile, const GURL& url) {
+  NavigateParams params(profile, url, ui::PAGE_TRANSITION_AUTO_TOPLEVEL);
+  params.disposition = WindowOpenDisposition::NEW_POPUP;
+  params.window_action = NavigateParams::WindowAction::kShowWindow;
+  const gfx::Rect work_area =
+      display::Screen::Get()->GetPrimaryDisplay().work_area();
+  gfx::Rect bounds = work_area;
+  bounds.ClampToCenteredSize(
+      gfx::Size(work_area.width() * kQuickLinkScreenShare,
+                work_area.height() * kQuickLinkScreenShare));
+  params.window_features.bounds = bounds;
+  params.window_features.has_x = true;
+  params.window_features.has_y = true;
+  params.window_features.has_width = true;
+  params.window_features.has_height = true;
+  Navigate(&params);
+  if (params.browser) {
+    MarkQuickLinkWindow(params.browser->GetSessionID().id());
+  }
+}
+
+}  // namespace
+
+bool ShowCommandBar(BrowserWindowInterface* browser) {
+  if (!browser ||
+      browser->GetType() != BrowserWindowInterface::Type::TYPE_NORMAL) {
+    return false;
+  }
+  const extensions::Extension* app = GoatApp(browser->GetProfile());
+  BrowserView* view = BrowserView::GetBrowserViewForBrowser(browser);
+  if (!app || !view) {
+    return false;
+  }
+  std::unique_ptr<extensions::ExtensionViewHost> host =
+      extensions::ExtensionViewHostFactory::CreatePopupHost(
+          *app, app->ResolveExtensionURL("commandbar.html"), browser);
+  if (!host) {
+    return false;
+  }
+  views::View* anchor = view->GetLocationBarView();
+  if (!anchor || !anchor->IsDrawn()) {
+    anchor = view->top_container();
+  }
+  ExtensionPopup::ShowPopup(browser, std::move(host), views::BubbleAnchor(anchor),
+                            views::BubbleBorder::TOP_CENTER,
+                            PopupShowAction::kShow, base::DoNothing());
+  return true;
+}
+
+content::WebContents* SearchOrNavigate(BrowserWindowInterface* browser,
+                                       const std::string& text) {
+  if (!browser || text.empty()) {
+    return nullptr;
+  }
+  AutocompleteMatch match;
+  AutocompleteClassifierFactory::GetForProfile(browser->GetProfile())
+      ->Classify(base::UTF8ToUTF16(text), false, false,
+                 metrics::OmniboxEventProto::BLANK, &match, nullptr);
+  if (!match.destination_url.is_valid() ||
+      !content::ChildProcessSecurityPolicy::GetInstance()->IsWebSafeScheme(
+          std::string(match.destination_url.scheme()))) {
+    return nullptr;
+  }
+  NavigateParams params(browser, match.destination_url, match.transition);
+  params.disposition = WindowOpenDisposition::NEW_FOREGROUND_TAB;
+  Navigate(&params);
+  return params.navigated_or_inserted_contents;
+}
+
+bool SetWindowAccent(BrowserWindowInterface* browser,
+                     std::optional<SkColor> color) {
+  // A window id the app read a moment ago may belong to a closed window.
+  if (!browser) {
+    return false;
+  }
+  BrowserView* view = BrowserView::GetBrowserViewForBrowser(browser);
+  if (!view || !view->browser_widget()) {
+    return false;
+  }
+  // The window's colour provider key carries the accent; GoatBrowser's
+  // colour mixer blends it into the frame surfaces.
+  view->browser_widget()->SetGoatWindowAccent(color);
+  return true;
+}
+
+bool BackdropEnabledForSession(Profile* profile) {
+#if BUILDFLAG(IS_WIN)
+  static std::optional<bool> enabled;
+  if (!enabled.has_value()) {
+    if (!profile) {
+      return false;
+    }
+    enabled = base::win::GetVersion() >= base::win::Version::WIN11_22H2 &&
+              profile->GetPrefs()->GetBoolean(kBackdropPref);
+    if (*enabled) {
+      base::CommandLine::ForCurrentProcess()->AppendSwitch(kBackdropSwitch);
+    }
+  }
+  return *enabled;
+#else
+  return false;
+#endif
+}
+
+bool IsBackdropWindow(const views::Widget* widget) {
+#if BUILDFLAG(IS_WIN)
+  // HWNDMessageHandler marks translucent windows with this property when it
+  // creates them; Widget::ShouldWindowContentsBeTransparent() answers a
+  // different question (a DWM-drawn native frame).
+  HWND hwnd = widget ? views::HWNDForWidget(widget) : nullptr;
+  return hwnd && ::GetProp(hwnd, ui::kWindowTranslucent);
+#else
+  return false;
+#endif
+}
+
+void ApplyWindowBackdrop(views::Widget* widget, bool dark) {
+#if BUILDFLAG(IS_WIN)
+  if (!IsBackdropWindow(widget)) {
+    return;
+  }
+  HWND hwnd = views::HWNDForWidget(widget);
+  DWM_SYSTEMBACKDROP_TYPE backdrop = DWMSBT_MAINWINDOW;
+  DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, &backdrop,
+                        sizeof(backdrop));
+  BOOL use_dark = dark;
+  DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, &use_dark,
+                        sizeof(use_dark));
+#endif
+}
+
+bool ToggleSidebar(BrowserWindowInterface* browser) {
+  if (!browser || browser->GetType() != BrowserWindowInterface::TYPE_NORMAL) {
+    return false;
+  }
+  return chrome::ExecuteCommand(browser, IDC_TOGGLE_VERTICAL_TABS_COLLAPSE);
+}
+
+void MarkQuickLinkWindow(int window_id) {
+  QuickLinkIds().push_back(window_id);
+}
+
+std::vector<int> QuickLinkWindowIds() {
+  return QuickLinkIds();
+}
+
+bool OpenExternalUrls(Profile* profile, const std::vector<GURL>& urls) {
+  if (!profile || urls.empty() || !GoatApp(profile)) {
+    return false;
+  }
+  const std::vector<LinkRule> rules = ReadRules(profile);
+  for (const GURL& url : urls) {
+    if (!url.is_valid()) {
+      continue;
+    }
+    const LinkRule* match = nullptr;
+    if (url.SchemeIsHTTPOrHTTPS()) {
+      const std::string host = NormalizeRuleHost(std::string(url.host()));
+      for (const LinkRule& rule : rules) {
+        if (HostMatchesRule(host, rule.host)) {
+          match = &rule;
+          break;
+        }
+      }
+    }
+    if (!match || !OpenInSpace(profile, url, match->space)) {
+      OpenQuickLink(profile, url);
+    }
+  }
+  return true;
+}
+
+std::string NormalizeRuleHost(const std::string& input) {
+  std::string text = base::ToLowerASCII(
+      base::TrimWhitespaceASCII(input, base::TRIM_ALL));
+  const size_t scheme = text.find("://");
+  if (scheme != std::string::npos) {
+    text = text.substr(scheme + 3);
+  }
+  const size_t end = text.find_first_of("/?#:");
+  if (end != std::string::npos) {
+    text = text.substr(0, end);
+  }
+  if (base::StartsWith(text, "www.")) {
+    text = text.substr(4);
+  }
+  return text;
+}
+
+bool HostMatchesRule(const std::string& host, const std::string& rule_host) {
+  if (host.empty() || rule_host.empty()) {
+    return false;
+  }
+  return host == rule_host || base::EndsWith(host, "." + rule_host);
+}
+
+}  // namespace goat
