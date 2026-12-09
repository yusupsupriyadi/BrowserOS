diff --git a/chrome/browser/ui/views/toolbar/browser_app_menu_button.h b/chrome/browser/ui/views/toolbar/browser_app_menu_button.h
index 022cc7f46e96563850aee6692a4c43375526a5e4..d7019da31c82d88633a6c23f01a2a951b66c9232 100644
--- a/chrome/browser/ui/views/toolbar/browser_app_menu_button.h
+++ b/chrome/browser/ui/views/toolbar/browser_app_menu_button.h
@@ -8,6 +8,7 @@
 #include "base/memory/raw_ptr.h"
 #include "base/memory/weak_ptr.h"
 #include "base/scoped_observation.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/ui/toolbar/app_menu_icon_controller.h"
 #include "chrome/browser/ui/toolbar/app_menu_model.h"
 #include "chrome/browser/ui/views/frame/app_menu_button.h"
@@ -17,6 +18,7 @@
 #include "ui/base/metadata/metadata_header_macros.h"
 #include "ui/gfx/animation/throb_animation.h"
 #include "ui/views/view.h"
+#include "ui/views/view_tracker.h"
 
 class ToolbarView;
 
@@ -66,7 +68,18 @@ class BrowserAppMenuButton : public AppMenuButton {
   // views::View:
   gfx::Size GetMinimumSize() const override;
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser hides this button and opens its menu from the logo at the top
+  // of the tab strip, so the menu anchors to that view while it is drawn.
+  void SetGoatAnchorView(views::View* anchor) { goat_anchor_.SetView(anchor); }
+  gfx::Rect GetAnchorBoundsInScreen() const override;
+#endif
+
  private:
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  views::ViewTracker goat_anchor_;
+#endif
+
   void OnTouchUiChanged();
 
   void ButtonPressed(const ui::Event& event);
