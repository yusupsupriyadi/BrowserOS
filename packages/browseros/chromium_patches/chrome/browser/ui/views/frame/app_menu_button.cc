diff --git a/chrome/browser/ui/views/frame/app_menu_button.cc b/chrome/browser/ui/views/frame/app_menu_button.cc
index e0d817653b6659e5d4f52cfa107aaa1017d8e8ed..a5d4ecb9ee3825e37bf5871a14886d47428d72d2 100644
--- a/chrome/browser/ui/views/frame/app_menu_button.cc
+++ b/chrome/browser/ui/views/frame/app_menu_button.cc
@@ -9,6 +9,7 @@
 #include "base/feature_list.h"
 #include "base/observer_list.h"
 #include "base/types/pass_key.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/ui/browser_actions.h"
 #include "chrome/browser/ui/browser_element_identifiers.h"
 #include "chrome/browser/ui/browser_window.h"
@@ -55,6 +56,13 @@ views::BubbleAnchor AppMenuButton::GetAnchor() {
   // in certain cases (e.g. content-fullscreen). In this case, use the fallback
   // anchor instead.
   auto* const elements = BrowserElementsViews::From(this);
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser keeps this button hidden, so bubbles can ask for an anchor
+  // while the window is still being built, before the fallback exists.
+  if (!elements || !elements->GetElement(kFallbackPopupAnchorElementId)) {
+    return views::BubbleAnchor(this);
+  }
+#endif
   CHECK(elements);
   auto* const element = elements->GetElement(kFallbackPopupAnchorElementId);
   CHECK(element);
