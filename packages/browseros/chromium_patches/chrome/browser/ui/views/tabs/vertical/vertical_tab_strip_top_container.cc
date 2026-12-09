diff --git a/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.cc b/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.cc
index d69e4dd30f732ec2767d5160b5fe22714e7d2e9d..e95ee54ba96e655dabd90a9889dfad2e0662676e 100644
--- a/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.cc
+++ b/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.cc
@@ -18,6 +18,13 @@
 #include "chrome/browser/ui/views/tabs/shared/tab_strip_combo_button.h"
 #include "chrome/browser/ui/views/tabs/shared/tab_strip_flat_edge_button.h"
 #include "chrome/browser/ui/views/tabs/vertical/top_container_button.h"
+#include "chrome/browser/ui/views/toolbar/toolbar_view.h"
+#include "chrome/grit/theme_resources.h"
+#include "skia/ext/image_operations.h"
+#include "ui/base/resource/resource_bundle.h"
+#include "ui/views/accessibility/view_accessibility.h"
+#include "ui/gfx/image/image_skia_operations.h"
+#include "ui/views/controls/button/image_button.h"
 #include "chrome/grit/generated_resources.h"
 #include "components/feature_engagement/public/feature_constants.h"
 #include "ui/base/l10n/l10n_util.h"
@@ -63,7 +70,48 @@ VerticalTabStripTopContainer::VerticalTabStripTopContainer(
       combo_button_orientation_ = state_controller->IsCollapsed()
                                       ? views::LayoutOrientation::kVertical
                                       : views::LayoutOrientation::kHorizontal);
+
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser's header holds its logo, which opens the app menu, and the
+  // collapse toggle. New tab and tab search live in the Spaces sidebar.
+  combo_button_->SetVisible(false);
+  constexpr int kGoatLogoSize = 20;
+  constexpr int kGoatLogoButtonSize = 28;
+  auto logo = std::make_unique<views::ImageButton>(base::BindRepeating(
+      &VerticalTabStripTopContainer::OnGoatLogoPressed,
+      base::Unretained(this)));
+  const gfx::ImageSkia* mark =
+      ui::ResourceBundle::GetSharedInstance().GetImageSkiaNamed(
+          IDR_PRODUCT_LOGO_32);
+  if (mark) {
+    logo->SetImageModel(
+        views::Button::STATE_NORMAL,
+        ui::ImageModel::FromImageSkia(
+            gfx::ImageSkiaOperations::CreateResizedImage(
+                *mark, skia::ImageOperations::RESIZE_BEST,
+                gfx::Size(kGoatLogoSize, kGoatLogoSize))));
+  }
+  logo->SetImageHorizontalAlignment(views::ImageButton::ALIGN_CENTER);
+  logo->SetImageVerticalAlignment(views::ImageButton::ALIGN_MIDDLE);
+  logo->SetPreferredSize(gfx::Size(kGoatLogoButtonSize, kGoatLogoButtonSize));
+  logo->SetTooltipText(u"GoatBrowser menu");
+  logo->GetViewAccessibility().SetName(u"GoatBrowser menu");
+  goat_logo_button_ = AddChildViewAt(std::move(logo), 0);
+#endif
+}
+
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+void VerticalTabStripTopContainer::OnGoatLogoPressed() {
+  BrowserView* browser_view = BrowserView::GetBrowserViewForBrowser(browser_);
+  if (!browser_view) {
+    return;
+  }
+  if (ToolbarView* toolbar = browser_view->toolbar()) {
+    toolbar->SetGoatAppMenuAnchor(goat_logo_button_);
+  }
+  browser_view->ShowAppMenu();
 }
+#endif
 
 VerticalTabStripTopContainer::~VerticalTabStripTopContainer() = default;
 
@@ -91,12 +139,20 @@ views::ProposedLayout VerticalTabStripTopContainer::CalculateProposedLayout(
 
   // Once the available width is below the collapse snap width, we update the
   // orientation in order to have smooth transition during animation.
-  if (combo_button_
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser's header is the logo and the toggle in one row, open or
+  // collapsed; the collapsed strip is exactly that row.
+  bool stack_buttons = false;
+#else
+  bool stack_buttons =
+      combo_button_
               ->GetPreferredSizeForOrientation(
                   views::LayoutOrientation::kHorizontal)
               .width() >= available_width ||
       available_width < VerticalTabStripRegionView::kCollapseSnapWidth ||
-      is_collapsed) {
+      is_collapsed;
+#endif
+  if (stack_buttons) {
     combo_button_orientation_ = views::LayoutOrientation::kVertical;
     int current_y = 0;
 
@@ -121,6 +177,19 @@ views::ProposedLayout VerticalTabStripTopContainer::CalculateProposedLayout(
       current_y = std::max(current_y, toolbar_height_);
     }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    if (goat_logo_button_) {
+      const gfx::Size pref_size = goat_logo_button_->GetPreferredSize();
+      int x = is_collapsed
+                  ? 0
+                  : std::max(0, (host_size.width() - pref_size.width()) / 2);
+      gfx::Rect bounds(x, current_y, pref_size.width(), pref_size.height());
+      layout.child_layouts.emplace_back(goat_logo_button_.get(), true, bounds);
+      host_size.SetToMax(gfx::Size(bounds.right(), 0));
+      current_y += pref_size.height();
+    }
+#endif
+
     if (unfocus_button_ && unfocus_button_->GetVisible()) {
       const gfx::Size pref_size = unfocus_button_->GetPreferredSize();
       int x = is_collapsed
@@ -225,9 +294,21 @@ views::ProposedLayout VerticalTabStripTopContainer::CalculateProposedLayout(
     }
 
     int current_y = 0;
+    int goat_offset = 0;
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    if (goat_logo_button_) {
+      // Design: the 20 px mark sits 14 px in, the toggle 46 px in.
+      const gfx::Size pref_size = goat_logo_button_->GetPreferredSize();
+      gfx::Rect bounds(left_alignment + 2,
+                       std::max(0, y_baseline - pref_size.height() / 2),
+                       pref_size.width(), pref_size.height());
+      layout.child_layouts.emplace_back(goat_logo_button_.get(), true, bounds);
+      goat_offset = bounds.right() - left_alignment;
+    }
+#endif
     if (unfocus_button_ && unfocus_button_->GetVisible()) {
       const gfx::Size pref_size = unfocus_button_->GetPreferredSize();
-      gfx::Rect bounds(left_alignment,
+      gfx::Rect bounds(left_alignment + goat_offset,
                        std::max(0, y_baseline - pref_size.height() / 2),
                        pref_size.width(), pref_size.height());
       layout.child_layouts.emplace_back(unfocus_button_.get(),
@@ -240,7 +321,7 @@ views::ProposedLayout VerticalTabStripTopContainer::CalculateProposedLayout(
 
     if (collapse_button_ && collapse_button_->GetVisible()) {
       const gfx::Size pref_size = collapse_button_->GetPreferredSize();
-      gfx::Rect bounds(left_alignment,
+      gfx::Rect bounds(left_alignment + goat_offset,
                        std::max(0, y_baseline - pref_size.height() / 2),
                        pref_size.width(), pref_size.height());
       layout.child_layouts.emplace_back(collapse_button_.get(),
@@ -302,6 +383,11 @@ TabStripFlatEdgeButton* VerticalTabStripTopContainer::GetTabSearchButton() {
 
 bool VerticalTabStripTopContainer::IsPositionInWindowCaption(
     const gfx::Point& point) {
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  if (goat_logo_button_ && IsHitInView(goat_logo_button_, point)) {
+    return false;
+  }
+#endif
   if (combo_button_ && IsHitInView(combo_button_, point)) {
     return false;
   }
