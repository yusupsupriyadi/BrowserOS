diff --git a/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.h b/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.h
index 27763751c72b75beb4f71359e336ed68f8671828..561767bb0b0c084e25f2842dfc431f095a7b5ad4 100644
--- a/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.h
+++ b/chrome/browser/ui/views/tabs/vertical/vertical_tab_strip_top_container.h
@@ -5,6 +5,7 @@
 #ifndef CHROME_BROWSER_UI_VIEWS_TABS_VERTICAL_VERTICAL_TAB_STRIP_TOP_CONTAINER_H_
 #define CHROME_BROWSER_UI_VIEWS_TABS_VERTICAL_VERTICAL_TAB_STRIP_TOP_CONTAINER_H_
 
+#include "chrome/browser/browseros/buildflags.h"
 #include "ui/menus/simple_menu_model.h"
 #include "ui/views/context_menu_controller.h"
 #include "ui/views/layout/delegating_layout_manager.h"
@@ -88,6 +89,12 @@ class VerticalTabStripTopContainer : public views::View,
  private:
   void OnCollapseButtonContextMenuClosed();
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Opens the browser's app menu from GoatBrowser's logo.
+  void OnGoatLogoPressed();
+  raw_ptr<views::View> goat_logo_button_ = nullptr;
+#endif
+
   // Calculates the width of the visible buttons and returns the sum along with
   // the padding between them.
   int GetPreferredWidth() const;
