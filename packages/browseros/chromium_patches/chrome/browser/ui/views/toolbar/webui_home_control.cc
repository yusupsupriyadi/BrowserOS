diff --git a/chrome/browser/ui/views/toolbar/webui_home_control.cc b/chrome/browser/ui/views/toolbar/webui_home_control.cc
index afd582b0c95d90926a6a56a60ea38d747df9e03e..14ad89fbc3dfec583c0743fe478782b09d36cbd2 100644
--- a/chrome/browser/ui/views/toolbar/webui_home_control.cc
+++ b/chrome/browser/ui/views/toolbar/webui_home_control.cc
@@ -3,6 +3,7 @@
 // found in the LICENSE file.
 
 #include "chrome/browser/ui/views/toolbar/webui_home_control.h"
+#include "chrome/browser/browseros/buildflags.h"
 
 #include "chrome/browser/profiles/profile.h"
 #include "chrome/browser/ui/actions/chrome_action_id.h"
@@ -115,7 +116,12 @@ void WebUIHomeControl::OnIsPinnedChanged() {
 
 void WebUIHomeControl::UpdateState() {
   auto state = toolbar_ui_api::mojom::HomeControlState::New();
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser's toolbar has no Home button.
+  state->should_be_shown = false;
+#else
   state->should_be_shown = is_pinned_ && !is_overflowed_;
+#endif
   state->is_context_menu_visible = menu_runner_ && menu_runner_->IsRunning();
   is_context_menu_visible_ = state->is_context_menu_visible;
 
