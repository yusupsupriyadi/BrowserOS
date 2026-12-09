diff --git a/chrome/browser/ui/views/omnibox/omnibox_placeholder_util.cc b/chrome/browser/ui/views/omnibox/omnibox_placeholder_util.cc
index a9a27b7c5f2dac0780cfeb6a540fd32ef0141ae0..9e5ee6bdbf5f3bda4df4de1f1365177b7ee32864 100644
--- a/chrome/browser/ui/views/omnibox/omnibox_placeholder_util.cc
+++ b/chrome/browser/ui/views/omnibox/omnibox_placeholder_util.cc
@@ -9,6 +9,7 @@
 #include "base/strings/strcat.h"
 #include "base/time/time.h"
 #include "chrome/browser/autocomplete/aim_eligibility_service_factory.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/search_engines/ai_mode_button_service_factory.h"
 #include "chrome/browser/search_engines/template_url_service_factory.h"
 #include "chrome/browser/ui/location_bar/location_bar.h"
@@ -57,6 +58,16 @@ void ComputePlaceholderText(
     return;
   }
   auto* controller = location_bar->GetOmniboxController();
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // An empty address reads as the window title at rest, and as a plain prompt
+  // while typing. GoatBrowser offers no AI Mode tab hint.
+  if (controller->edit_model()->keyword_placeholder().empty()) {
+    out_placeholder_text = controller->edit_model()->is_caret_visible()
+                               ? u"Search or type a web address"
+                               : u"GoatBrowser";
+    return;
+  }
+#endif
   if (!controller->edit_model()->keyword_placeholder().empty()) {
     // If `keyword_placeholder()` is set, then the user is in a keyword mode
     // that has placeholder text, so display that.
