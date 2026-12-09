diff --git a/chrome/browser/ui/views/frame/browser_desktop_window_tree_host_win.cc b/chrome/browser/ui/views/frame/browser_desktop_window_tree_host_win.cc
index 49786bd90d798fe094a8066cd02658d47a724776..5888a61080913af407df952c1082721de275912f 100644
--- a/chrome/browser/ui/views/frame/browser_desktop_window_tree_host_win.cc
+++ b/chrome/browser/ui/views/frame/browser_desktop_window_tree_host_win.cc
@@ -42,6 +42,7 @@
 #include "ui/base/mojom/window_show_state.mojom.h"
 #include "ui/base/theme_provider.h"
 #include "ui/base/win/hwnd_metrics.h"
+#include "ui/base/win/internal_constants.h"
 #include "ui/display/screen.h"
 #include "ui/display/win/screen_win.h"
 #include "ui/gfx/geometry/point.h"
@@ -374,6 +375,13 @@ bool BrowserDesktopWindowTreeHostWin::GetDwmFrameInsetsInPixels(
     return false;
   }
 
+  // A translucent window (GoatBrowser's backdrop) is glass all over, so the
+  // system backdrop shows wherever the frame is see-through.
+  if (::GetProp(GetHWND(), ui::kWindowTranslucent)) {
+    *insets = gfx::Insets(-1);
+    return true;
+  }
+
   // Don't extend the glass in at all if it won't be visible.
   *insets = gfx::Insets();
   return true;
