diff --git a/chrome/browser/ui/views/toolbar/webui_split_tabs_control.cc b/chrome/browser/ui/views/toolbar/webui_split_tabs_control.cc
index 2d98b3d9ab6837377959ba8572532007ea77a03d..938462bcca1b03037b5c4de90a4a241d28170296 100644
--- a/chrome/browser/ui/views/toolbar/webui_split_tabs_control.cc
+++ b/chrome/browser/ui/views/toolbar/webui_split_tabs_control.cc
@@ -3,6 +3,7 @@
 // found in the LICENSE file.
 
 #include "chrome/browser/ui/views/toolbar/webui_split_tabs_control.h"
+#include "chrome/browser/browseros/buildflags.h"
 
 #include "base/functional/bind.h"
 #include "base/functional/callback.h"
@@ -186,7 +187,13 @@ void WebUISplitTabsControl::UpdateState() {
   auto s = webui_toolbar::ComputeTabSplitStatus(delegate_->GetBrowser());
   state->is_current_tab_split = s.is_split;
   state->location = s.location;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser shows it only while the active tab is split, so the split
+  // can still be ended from the toolbar.
+  state->should_be_shown = s.is_split;
+#else
   state->should_be_shown = pin_state_.GetValue() || s.is_split;
+#endif
   state->is_context_menu_visible = menu_runner_ && menu_runner_->IsRunning();
   state->menu_open_token = menu_open_token_;
   UpdateVisibility(state.get());
