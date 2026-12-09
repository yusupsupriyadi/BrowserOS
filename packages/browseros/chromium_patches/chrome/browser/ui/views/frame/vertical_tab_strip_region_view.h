diff --git a/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.h b/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.h
index 76f8e997d61b2d606024eb72e6bcaf538265d290..4cd560b9240c8bc01253535cd75ab0533b5cb124 100644
--- a/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.h
+++ b/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.h
@@ -12,6 +12,7 @@
 #include "base/memory/raw_ptr.h"
 #include "base/time/time.h"
 #include "base/timer/timer.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/ui/animation/browser_animation_types.h"
 #include "chrome/browser/ui/omnibox/omnibox_tab_helper.h"
 #include "chrome/browser/ui/tabs/tab_data.h"
@@ -36,6 +37,9 @@ class VerticalTabStripTopContainer;
 class VerticalTabStripBottomContainer;
 class VerticalTabStripFocusSwipeController;
 class ShadowFrameView;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+class GoatSpacesStripView;
+#endif
 
 namespace tabs {
 class VerticalTabStripStateController;
@@ -66,7 +70,13 @@ class VerticalTabStripRegionView final
   // TODO(crbug.com/465832180): Replace constant based width final max width for
   // view.
   static constexpr int kUncollapsedMaxWidth = 400;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Collapsed, GoatBrowser's strip is its header: the logo and the toggle side
+  // by side at the start of the toolbar row.
+  static constexpr int kCollapsedWidth = 76;
+#else
   static constexpr int kCollapsedWidth = 56;
+#endif
   // TODO(crbug.com/465833741): Determine snapping behavior.
   static constexpr int kCollapseSnapWidth =
       (kUncollapsedMinWidth + kCollapsedWidth) / 2;
@@ -242,6 +252,10 @@ class VerticalTabStripRegionView final
   raw_ptr<views::Separator> top_button_separator_ = nullptr;
   raw_ptr<VerticalTabStripBottomContainer> bottom_button_container_ = nullptr;
   raw_ptr<views::View> gemini_button_ = nullptr;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser shows its Spaces sidebar here instead of the tab rows.
+  raw_ptr<GoatSpacesStripView> goat_spaces_ = nullptr;
+#endif
   raw_ptr<views::ResizeArea> resize_area_ = nullptr;
   raw_ptr<ShadowFrameView> shadow_frame_ = nullptr;
   int resize_area_width_;
