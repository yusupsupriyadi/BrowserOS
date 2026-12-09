diff --git a/chrome/browser/ui/views/extensions/extension_view_views.cc b/chrome/browser/ui/views/extensions/extension_view_views.cc
index 3c515b480a110ad657fcf3819c13f962e21f7f7e..e282a649b9882ab554e7ed266b96f7ca57cb9547 100644
--- a/chrome/browser/ui/views/extensions/extension_view_views.cc
+++ b/chrome/browser/ui/views/extensions/extension_view_views.cc
@@ -6,6 +6,7 @@
 
 #include "base/functional/bind.h"
 #include "build/build_config.h"
+#include "chrome/browser/browseros/core/browseros_constants.h"
 #include "chrome/browser/extensions/extension_view_host.h"
 #include "chrome/browser/profiles/profile.h"
 #include "chrome/browser/ui/views/extensions/extension_popup.h"
@@ -136,6 +137,19 @@ void ExtensionViewViews::OnLoaded() {
 
   SetVisible(true);
   ResizeDueToAutoResize(web_contents(), pending_preferred_size_);
+
+  // BrowserOS: Auto-focus side panel after loading. RequestFocus() in
+  // PopulateSidePanel() fires before the RWHV exists, so re-request here.
+  // GoatBrowser's Spaces strip loads with every window, so it never takes
+  // focus from the page.
+  const bool goat_strip =
+      parent() && parent()->GetClassName() == "GoatSpacesStripView";
+  if (host_->extension_host_type() ==
+          extensions::mojom::ViewType::kExtensionSidePanel &&
+      browseros::IsActiveBrowserOSExtension(host_->extension_id()) &&
+      !goat_strip) {
+    RequestFocus();
+  }
 }
 
 ui::Cursor ExtensionViewViews::GetCursor(const ui::MouseEvent& event) {
