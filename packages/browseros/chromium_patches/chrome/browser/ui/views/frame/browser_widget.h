diff --git a/chrome/browser/ui/views/frame/browser_widget.h b/chrome/browser/ui/views/frame/browser_widget.h
index d384a2c99a1c1d8f160de20ea8518a6a4cc5ab71..8acd8f5676a3673aa3800366e896cf125d17c96d 100644
--- a/chrome/browser/ui/views/frame/browser_widget.h
+++ b/chrome/browser/ui/views/frame/browser_widget.h
@@ -8,6 +8,7 @@
 #include "base/memory/raw_ptr.h"
 #include "build/build_config.h"
 #include "content/public/browser/keyboard_event_processing_result.h"
+#include "third_party/skia/include/core/SkColor.h"
 #include "ui/base/mojom/menu_source_type.mojom-forward.h"
 #include "ui/base/mojom/window_show_state.mojom-forward.h"
 #include "ui/base/pointer/touch_ui_controller.h"
@@ -132,6 +133,10 @@ class BrowserWidget : public views::Widget,
   void SetTabDragKind(TabDragKind tab_drag_kind);
   TabDragKind tab_drag_kind() const { return tab_drag_kind_; }
 
+  // GoatBrowser: tints this window's frame with its space's colour, or
+  // clears the tint. See ColorProviderKey::goat_window_accent.
+  void SetGoatWindowAccent(std::optional<SkColor> accent);
+
  protected:
   // views::Widget:
   void OnNativeThemeUpdated(ui::NativeTheme* observed_theme) override;
@@ -140,6 +145,8 @@ class BrowserWidget : public views::Widget,
  private:
   const ui::ThemeProvider* GetBaseThemeProvider() const;
 
+  std::optional<SkColor> goat_window_accent_;
+
   void OnTouchUiChanged();
   void OnGlassFrameEligibilityChanged(bool is_eligible);
 
