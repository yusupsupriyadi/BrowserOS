diff --git a/chrome/browser/ui/views/toolbar/toolbar_view.h b/chrome/browser/ui/views/toolbar/toolbar_view.h
index 0520c2901223d569f0266421d2e6c6f7dbaff718..af546d33e7bd5416cb536c377224d8f2eadc06b8 100644
--- a/chrome/browser/ui/views/toolbar/toolbar_view.h
+++ b/chrome/browser/ui/views/toolbar/toolbar_view.h
@@ -13,6 +13,7 @@
 #include "base/memory/raw_ptr.h"
 #include "base/memory/weak_ptr.h"
 #include "base/scoped_observation.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/command_observer.h"
 #include "chrome/browser/glic/browser_ui/glic_split_button_delegate.h"
 #include "chrome/browser/ui/browser_window/public/browser_window_features.h"
@@ -120,6 +121,11 @@ class ToolbarView : public views::AccessiblePaneView,
   // Create the contents of the Browser Toolbar.
   void Init();
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Anchors the hidden app menu to `anchor`, GoatBrowser's tab strip logo.
+  void SetGoatAppMenuAnchor(views::View* anchor);
+#endif
+
   // Forces the toolbar (and transitively the location bar) to update its
   // current state.  If |tab| is non-NULL, we're switching (back?) to this tab
   // and should restore any previous location bar state (such as user editing)
