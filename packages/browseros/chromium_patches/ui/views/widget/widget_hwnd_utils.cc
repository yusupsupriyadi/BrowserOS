diff --git a/ui/views/widget/widget_hwnd_utils.cc b/ui/views/widget/widget_hwnd_utils.cc
index 56ed7cad8652cf57e597bb7f369e9e659ea6ed4d..f02e99dfc69396f91b0c8311366a41019995b10e 100644
--- a/ui/views/widget/widget_hwnd_utils.cc
+++ b/ui/views/widget/widget_hwnd_utils.cc
@@ -99,8 +99,11 @@ WindowStyles CalculateWindowStylesFromInitParams(
       styles.ex_style |=
           native_widget_delegate->IsDialogBox() ? WS_EX_DLGMODALFRAME : 0;
 
-      // See layered window comment below.
-      if (is_translucent) {
+      // See layered window comment below. GoatBrowser's backdrop wants the
+      // blur behind its translucent browser windows and needs them resizable,
+      // so they keep their frame styles when its switch is on.
+      if (is_translucent && !base::CommandLine::ForCurrentProcess()->HasSwitch(
+                                "goat-window-backdrop")) {
         styles.style &= static_cast<DWORD>(~(WS_THICKFRAME | WS_CAPTION));
       }
       break;
