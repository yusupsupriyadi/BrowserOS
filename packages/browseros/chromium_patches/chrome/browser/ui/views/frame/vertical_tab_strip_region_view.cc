diff --git a/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc b/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc
index b7cdb8f55758ada28f37ffe6b78cfe1725fbc291..034ff846d46980976abf372e53bcb16bee429927 100644
--- a/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc
+++ b/chrome/browser/ui/views/frame/vertical_tab_strip_region_view.cc
@@ -16,6 +16,7 @@
 #include "base/metrics/user_metrics_action.h"
 #include "base/time/time.h"
 #include "chrome/browser/ui/actions/chrome_action_id.h"
+#include "chrome/browser/ui/views/frame/goat_spaces_strip_view.h"
 #include "chrome/browser/ui/animation/browser_animation_controller.h"
 #include "chrome/browser/ui/animation/browser_animation_types.h"
 #include "chrome/browser/ui/browser_actions.h"
@@ -160,6 +161,20 @@ VerticalTabStripRegionView::VerticalTabStripRegionView(
 
   gemini_button_ = AddChildView(std::make_unique<views::View>());
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // The Spaces sidebar fills the column below the header; it has its own new
+  // tab row, so the separator and the bottom buttons go.
+  top_button_separator_->SetVisible(false);
+  bottom_button_container_->SetVisible(false);
+  goat_spaces_ =
+      AddChildView(std::make_unique<GoatSpacesStripView>(browser_view));
+  goat_spaces_->SetProperty(
+      views::kFlexBehaviorKey,
+      views::FlexSpecification(views::MinimumFlexSizeRule::kScaleToZero,
+                               views::MaximumFlexSizeRule::kUnbounded));
+  goat_spaces_->SetVisible(!state_controller_->IsCollapsed());
+#endif
+
   resize_area_ = AddChildView(std::make_unique<views::ResizeArea>(this));
   resize_area_->SetProperty(views::kViewIgnoredByLayoutKey, true);
   resize_area_->SetFocusBehavior(views::View::FocusBehavior::ACCESSIBLE_ONLY);
@@ -744,6 +759,11 @@ void VerticalTabStripRegionView::OnTabStripViewSet() {
   CHECK(separator_index.has_value());
   ReorderChildView(tab_strip_view(), separator_index.value() + 1);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // The tab model and keyboard switching stay; only the rows are hidden.
+  tab_strip_view()->SetVisible(false);
+#endif
+
   OnCollapseStateChanged(state_controller_->GetCollapseState());
 }
 
@@ -772,6 +792,13 @@ void VerticalTabStripRegionView::OnCollapseStateChanged(
     tab_strip_view()->SetCollapsedState(collapsed);
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // The sidebar page needs the full width; collapsed shows only the header.
+  if (goat_spaces_) {
+    goat_spaces_->SetVisible(!collapsed);
+  }
+#endif
+
   if ((state == tabs::VerticalTabStripCollapseState::kCollapsing) ||
       (state == tabs::VerticalTabStripCollapseState::kExpanded &&
        IsAnimatingSize())) {
