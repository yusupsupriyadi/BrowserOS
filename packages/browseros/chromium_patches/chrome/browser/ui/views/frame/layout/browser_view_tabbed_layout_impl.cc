diff --git a/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc b/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc
index 29dfbde914c55ad1453a1c70998c9299b49c1132..773bd79046acde5cb54b029b39c96f2c16b9cc9b 100644
--- a/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc
+++ b/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc
@@ -15,6 +15,7 @@
 #include "base/trace_event/common/trace_event_common.h"
 #include "base/trace_event/trace_event.h"
 #include "build/build_config.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/ui/animation/browser_animation_controller.h"
 #include "chrome/browser/ui/animation/browser_animation_types.h"
 #include "chrome/browser/ui/browser_window/public/browser_window_interface.h"
@@ -62,7 +63,13 @@
 namespace {
 
 // Minimum area next to caption buttons to use as a grab handle.
-constexpr int kVerticalTabsGrabHandleSize = 40;
+constexpr int kVerticalTabsGrabHandleSize = 5;
+
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+// GoatBrowser shows the page as a card set into the window frame.
+constexpr int kGoatPageCardInset = 8;
+constexpr float kGoatPageCardRadius = 10.0f;
+#endif
 
 // Maximum portion of the window a "size-restricted" contents-height side panel
 // can take up. This is not the only limit on side panel size.
@@ -1082,6 +1089,22 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
     params.SetTop(top_container_layout.bounds.bottom());
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Below the toolbar the page becomes a card. The side panel's shadow box
+  // already pads the page, and fullscreen keeps it edge to edge.
+  const bool goat_page_card = !layout_data_->separator_info.shadow_box &&
+                              !is_fullscreen(layout_data_->window_state);
+  if (goat_page_card) {
+    params.Inset(gfx::Insets::TLBR(0, kGoatPageCardInset, kGoatPageCardInset,
+                                   kGoatPageCardInset));
+    unclipped_contents_region.Inset(
+        gfx::Insets::TLBR(0, kGoatPageCardInset, 0, kGoatPageCardInset));
+    if (main_background_layout) {
+      main_background_layout->visibility = true;
+    }
+  }
+#endif
+
   // Lay out infobar container.
   const bool infobar_visible = delegate().IsInfobarVisible();
   if (IsParentedTo(views().infobar_container, views().browser_view)) {
@@ -1214,6 +1237,14 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
     }
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  if (!in_glass_mode()) {
+    views().multi_contents_view->SetBackgroundRadii(
+        goat_page_card ? gfx::RoundedCornersF(kGoatPageCardRadius)
+                       : gfx::RoundedCornersF());
+  }
+#endif
+
   // If the window goes out of glass mode, these changes won't hurt anything.
   if (in_glass_mode()) {
     gfx::RoundedCornersF content_corners;
