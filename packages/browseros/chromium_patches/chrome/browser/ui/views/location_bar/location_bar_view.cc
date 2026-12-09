diff --git a/chrome/browser/ui/views/location_bar/location_bar_view.cc b/chrome/browser/ui/views/location_bar/location_bar_view.cc
index 9251f8590b1ad0ee0db49d3e013d946162ca02a8..3e5628fb7c9a8725656f136b3ba556a0517394c3 100644
--- a/chrome/browser/ui/views/location_bar/location_bar_view.cc
+++ b/chrome/browser/ui/views/location_bar/location_bar_view.cc
@@ -16,6 +16,7 @@
 #include "base/metrics/field_trial_params.h"
 #include "base/trace_event/trace_event.h"
 #include "build/build_config.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/app/vector_icons/vector_icons.h"
 #include "chrome/browser/actor/ui/actor_ui_window_controller.h"
 #include "chrome/browser/autocomplete/aim_eligibility_service_factory.h"
@@ -665,6 +666,12 @@ void LocationBarView::RemovedFromWidget() {
 void LocationBarView::OnDidChangeFocus(views::View* before, views::View* now) {
   if (Contains(before) != Contains(now)) {
     NotifyFocusChanged();
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    // Switch between the title look and the editable omnibox.
+    RefreshPageActionContainerViewAndIconsVisibility(
+        ShouldHidePageActionIcons());
+    InvalidateLayout();
+#endif
   }
 
   // TODO(crbug.com/376283383): Remove things below once Lens Overlay is
@@ -768,6 +775,19 @@ void LocationBarView::Layout(PassKey) {
 
   selected_keyword_view_->SetVisible(false);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // At rest GoatBrowser shows the address like a window title: centered text
+  // with no page info icon or page actions. Focus brings the full omnibox back.
+  const bool goat_title =
+      !HasFocus() &&
+      !GetOmniboxController()->edit_model()->user_input_in_progress() &&
+      !omnibox_controller_->IsPopupOpen() && !ShouldShowKeywordBubble();
+  omnibox_view_->SetHorizontalAlignment(goat_title ? gfx::ALIGN_CENTER
+                                                   : gfx::ALIGN_LEFT);
+#else
+  constexpr bool goat_title = false;
+#endif
+
   // TODO(manukh): Move constants to layout_constants.cc.
   // The padding between the left edges of the location bar and the LHS icon,
   // e.g. the page info icon, the google G icon, the selected suggestion icon.
@@ -853,7 +873,9 @@ void LocationBarView::Layout(PassKey) {
     }
   }
 
-  if (ShouldShowKeywordBubble()) {
+  if (goat_title) {
+    location_icon_view_->SetVisible(false);
+  } else if (ShouldShowKeywordBubble()) {
     location_icon_view_->SetVisible(false);
     leading_decorations.AddDecoration(
         vertical_padding, location_height, false, kLeadingDecorationMaxFraction,
@@ -876,6 +898,12 @@ void LocationBarView::Layout(PassKey) {
 
   auto add_trailing_decoration = [&](View* view, int intra_item_padding,
                                      int edge_padding) {
+    if (goat_title && view != nullptr &&
+        (view == page_action_container_ || view == ai_mode_hint_label_ ||
+         view == clear_all_button_)) {
+      view->SetBoundsRect(gfx::Rect());
+      return;
+    }
     if (view->GetVisible()) {
       trailing_decorations.AddDecoration(
           vertical_padding, location_height, /*auto_collapse=*/false,
@@ -884,7 +912,9 @@ void LocationBarView::Layout(PassKey) {
   };
 
   if (features::IsPageActionsElevatedToolbarEnabled()) {
-    if (page_action_container_ && page_action_container_->GetVisible()) {
+    if (goat_title && page_action_container_) {
+      page_action_container_->SetBoundsRect(gfx::Rect());
+    } else if (page_action_container_ && page_action_container_->GetVisible()) {
       const bool is_capsule_active = page_action_container_->IsCapsuleActive();
       const int capsule_height =
           page_actions::PageActionContainerView::GetCapsuleHeight();
@@ -1284,6 +1314,13 @@ bool LocationBarView::ShouldHidePageActionIcons() const {
     return false;
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // The title look shows no page actions; they return with focus.
+  if (!HasFocus()) {
+    return true;
+  }
+#endif
+
   // When the user is typing in the omnibox, the page action icons are no longer
   // associated with the current omnibox text, so hide them.
   if (GetOmniboxController()->edit_model()->user_input_in_progress()) {
