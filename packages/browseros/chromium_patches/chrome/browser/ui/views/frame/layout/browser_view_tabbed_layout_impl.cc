diff --git a/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc b/chrome/browser/ui/views/frame/layout/browser_view_tabbed_layout_impl.cc
index 29dfbde914c55ad1453a1c70998c9299b49c1132..837dc579ce4bd8611471efef88c2ba57b0fe7200 100644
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
@@ -766,6 +773,17 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
 
   // Lay out vertical tab strip if visible.
   int collapsed_vertical_tab_strip_adjustment = 0;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Collapsed, GoatBrowser's strip shrinks to its header at the start of the
+  // toolbar row and the page takes the full width below, per the design's
+  // closed-sidebar window. On hover the strip still flies out over the page.
+  const bool goat_collapsed =
+      layout_data_->tab_strip_type == TabStripType::kVertical &&
+      horizontal_layout.vertical_tab_strip_collapsed_state ==
+          VerticalTabStripCollapsedState::kCollapsed;
+  int goat_header_width = 0;
+  ProposedLayout* goat_strip_layout = nullptr;
+#endif
   const VerticalTabStripAnimation& vertical_tab_strip_animation =
       layout_data_->vertical_tab_strip_animation;
   gfx::Rect vertical_tab_strip_bounds;
@@ -820,7 +838,15 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
 
       const int inset_amount = horizontal_layout.vertical_tab_strip_width -
                                GetVerticalTabStripContentOverlap();
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+      if (goat_collapsed) {
+        goat_header_width = inset_amount;
+      } else {
+        params.InsetHorizontal(inset_amount, /*leading=*/true);
+      }
+#else
       params.InsetHorizontal(inset_amount, /*leading=*/true);
+#endif
 
       // Let the vertical tab strip animate out over the content.
       if (vertical_tab_strip_animation.current_motion) {
@@ -832,10 +858,20 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
         unclipped_contents_region.Inset(gfx::Insets::TLBR(
             0, VerticalTabStripRegionView::kCollapsedWidth, 0, 0));
       } else {
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+        if (!goat_collapsed) {
+          unclipped_contents_region.Inset(gfx::Insets::TLBR(
+              0, horizontal_layout.vertical_tab_strip_width, 0, 0));
+        }
+#else
         unclipped_contents_region.Inset(gfx::Insets::TLBR(
             0, horizontal_layout.vertical_tab_strip_width, 0, 0));
+#endif
       }
     }
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    goat_strip_layout = &
+#endif
     layout.AddChild(views().vertical_tab_strip_region_view,
                     vertical_tab_strip_bounds,
                     layout_data_->tab_strip_type == TabStripType::kVertical);
@@ -855,9 +891,15 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
   if (IsParentedTo(views().vertical_tab_strip_top_corner,
                    views().browser_view)) {
     gfx::Rect corner_bounds;
-    const bool top_corner_visible =
+    bool top_corner_visible =
         layout_data_->tab_strip_type == TabStripType::kVertical &&
         vertical_tab_strip_animation.top_corner > 0.0;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    // The strip shares the frame's colour, so its corners would only show as
+    // stray outline arcs; keep them for the hover fly-out.
+    top_corner_visible = top_corner_visible &&
+                         vertical_tab_strip_animation.expand_on_hover_width > 0.0;
+#endif
 
     // The top corner is drawn when the tabstrip goes all the way to the top.
     if (top_corner_visible) {
@@ -878,9 +920,14 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
   if (IsParentedTo(views().vertical_tab_strip_bottom_corner,
                    views().browser_view)) {
     gfx::Rect corner_bounds;
-    const bool bottom_corner_visible =
+    bool bottom_corner_visible =
         layout_data_->tab_strip_type == TabStripType::kVertical &&
         vertical_tab_strip_animation.bottom_corner > 0.0;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    bottom_corner_visible =
+        bottom_corner_visible &&
+        vertical_tab_strip_animation.expand_on_hover_width > 0.0;
+#endif
     if (bottom_corner_visible) {
       auto preferred =
           views().vertical_tab_strip_bottom_corner->GetPreferredSize();
@@ -940,14 +987,32 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
         layout.AddChild(views().top_container, gfx::Rect());
 
     // Calculate the params for laying out the top container.
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    BrowserLayoutParams top_params = params;
+    if (goat_header_width > 0) {
+      top_params.InsetHorizontal(goat_header_width, /*leading=*/true);
+    }
+#else
+    const BrowserLayoutParams& top_params = params;
+#endif
     auto top_container_params =
-        params.InLocalCoordinates(params.visual_client_area);
+        top_params.InLocalCoordinates(top_params.visual_client_area);
 
     const gfx::Rect top_container_local_bounds = CalculateTopContainerLayout(
         top_container_layout, top_container_params, needs_exclusion);
     top_container_layout.bounds =
-        GetTopContainerBoundsInParent(top_container_local_bounds, params);
+        GetTopContainerBoundsInParent(top_container_local_bounds, top_params);
     params.SetTop(top_container_layout.bounds.bottom());
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    // At rest the collapsed strip is only as tall as the toolbar row.
+    if (goat_strip_layout && goat_header_width > 0 &&
+        vertical_tab_strip_animation.expand_on_hover_width == 0.0 &&
+        !vertical_tab_strip_animation.current_motion) {
+      goat_strip_layout->bounds.set_height(std::max(
+          0, top_container_layout.bounds.bottom() -
+                 goat_strip_layout->bounds.y()));
+    }
+#endif
 
     // Possibly bump the leading margin of the top container out to cover the
     // caption buttons, leaving all of the child views in the same absolute
@@ -1082,6 +1147,22 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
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
@@ -1214,6 +1295,14 @@ BrowserViewTabbedLayoutImpl::CalculateProposedLayout(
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
@@ -1619,8 +1708,13 @@ void BrowserViewTabbedLayoutImpl::DoPostLayoutVisualAdjustments(
                                           vertical_tabs_bottom_corner_amount) *
             frame_color.opacity,
     };
-    // Vertical tab strip always draws trailing edge.
+    // Vertical tab strip always draws trailing edge. GoatBrowser's strip
+    // shares the frame's colour, so it draws one only while flying out.
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    vertical_tabs_outline.trailing = animation.expand_on_hover_width > 0.0;
+#else
     vertical_tabs_outline.trailing = true;
+#endif
     // Top edge is drawn when the tabstrip is not flush with the edge of the
     // screen, or with a visual element that provides a natural border.
     if (animation.expand_on_hover_width > 0.0 || animation.top_corner < 0.0 ||
