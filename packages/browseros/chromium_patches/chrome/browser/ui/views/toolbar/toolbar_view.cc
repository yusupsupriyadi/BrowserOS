diff --git a/chrome/browser/ui/views/toolbar/toolbar_view.cc b/chrome/browser/ui/views/toolbar/toolbar_view.cc
index bfc981b7ee720c039cd927c5cfc717ed72fa1bd5..6f11aa6210809b086431da03a27475b8e03dee86 100644
--- a/chrome/browser/ui/views/toolbar/toolbar_view.cc
+++ b/chrome/browser/ui/views/toolbar/toolbar_view.cc
@@ -5,6 +5,7 @@
 #include "chrome/browser/ui/views/toolbar/toolbar_view.h"
 
 #include <algorithm>
+#include <initializer_list>
 #include <memory>
 #include <utility>
 
@@ -21,10 +22,12 @@
 #include "base/strings/utf_string_conversions.h"
 #include "base/trace_event/trace_event.h"
 #include "build/build_config.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/app/chrome_command_ids.h"
 #include "chrome/browser/actor/ui/actor_ui_metrics.h"
 #include "chrome/browser/actor/ui/task_list_bubble/actor_task_list_bubble.h"
 #include "chrome/browser/actor/ui/task_list_bubble/actor_task_list_bubble_controller.h"
+#include "chrome/browser/browseros/customization/customization_pref_names.h"
 #include "chrome/browser/command_updater.h"
 #include "chrome/browser/glic/browser_ui/glic_actor_nudge_controller.h"
 #include "chrome/browser/glic/browser_ui/glic_actor_task_icon_manager_factory.h"
@@ -409,7 +412,14 @@ void ToolbarView::Init() {
   // profile (only regular and incognito profiles host extensions).
   if (!browser_->GetProfile()->IsGuestSession() &&
       !features::IsWebUIExtensionsContainerEnabled()) {
-    extensions_container = std::make_unique<ExtensionsToolbarDesktop>(browser_);
+    // BrowserOS: with browseros.show_extensions_toolbar off, e.g. forced by
+    // --disable-browseros-features=ExtensionsToolbar, use the auto-hide mode of
+    // web-app windows. The area then appears only while an extension popup or
+    // the extensions menu needs it, so popups keep their anchor.
+    extensions_container = std::make_unique<ExtensionsToolbarDesktop>(
+        browser_, prefs->GetBoolean(browseros::prefs::kShowExtensionsToolbar)
+                      ? ExtensionsToolbarDesktop::DisplayMode::kNormal
+                      : ExtensionsToolbarDesktop::DisplayMode::kAutoHide);
 
     toolbar_divider = std::make_unique<ToolbarDivider>();
   }
@@ -598,6 +608,12 @@ void ToolbarView::Init() {
     avatar_ = AddChildView(std::make_unique<AvatarToolbarButton>(browser_));
     bool show_avatar_toolbar_button =
         AvatarToolbarButtonInterface::CanShowForProfile(browser_->GetProfile());
+    // BrowserOS: browseros.show_avatar_button can hide it, e.g. forced off by
+    // --disable-browseros-features=AvatarButton. Nothing changes the avatar's
+    // visibility after this, so reading the pref once per window is enough.
+    if (!prefs->GetBoolean(browseros::prefs::kShowAvatarButton)) {
+      show_avatar_toolbar_button = false;
+    }
     avatar_->SetVisible(show_avatar_toolbar_button);
   }
 
@@ -668,6 +684,17 @@ void ToolbarView::Init() {
     home_->SetVisible(show_home_button_.GetValue());
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser's toolbar keeps navigation, the address and extensions. The
+  // app menu still exists, hidden: it opens from the tab strip's logo.
+  for (views::View* view : std::initializer_list<views::View*>{
+           home_, split_tabs_, avatar_, app_menu_button_}) {
+    if (view) {
+      view->SetVisible(false);
+    }
+  }
+#endif
+
   auto* vertical_tab_strip_state_controller =
       tabs::VerticalTabStripStateController::From(browser_view_->browser());
   if (vertical_tab_strip_state_controller) {
@@ -1674,6 +1701,12 @@ void ToolbarView::LayoutCommon() {
 
   gfx::Insets interior_margin =
       GetLayoutInsets(LayoutInset::TOOLBAR_INTERIOR_MARGIN);
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // 34 px controls plus 3 px above and below make the 40 px toolbar of the
+  // GoatBrowser window design.
+  interior_margin.set_top(3);
+  interior_margin.set_bottom(3);
+#endif
 
   const bool is_trailing_contextual_tasks_visible =
       IsTrailingContextualTasksButtonVisible();
@@ -2084,10 +2117,21 @@ void ToolbarView::OnShowForwardButtonChanged() {
   InvalidateLayout();
 }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+void ToolbarView::SetGoatAppMenuAnchor(views::View* anchor) {
+  if (app_menu_button_) {
+    app_menu_button_->SetGoatAnchorView(anchor);
+  }
+}
+#endif
+
 void ToolbarView::OnShowHomeButtonChanged() {
+#if !BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser keeps the Home button hidden whatever the pref says.
   if (home_) {
     home_->SetVisible(show_home_button_.GetValue());
   }
+#endif
 }
 
 void ToolbarView::OnTouchUiChanged() {
