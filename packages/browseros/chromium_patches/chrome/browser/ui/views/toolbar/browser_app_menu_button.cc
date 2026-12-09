diff --git a/chrome/browser/ui/views/toolbar/browser_app_menu_button.cc b/chrome/browser/ui/views/toolbar/browser_app_menu_button.cc
index 8701f3b1b5c4047935e2dd4a70564872b8cd74b4..cef367d562d016faf0cf119b326ad1393efd80ef 100644
--- a/chrome/browser/ui/views/toolbar/browser_app_menu_button.cc
+++ b/chrome/browser/ui/views/toolbar/browser_app_menu_button.cc
@@ -80,6 +80,16 @@ void BrowserAppMenuButton::SetTypeAndSeverity(
   UpdateThemeBasedState();
 }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+gfx::Rect BrowserAppMenuButton::GetAnchorBoundsInScreen() const {
+  const views::View* anchor = goat_anchor_.view();
+  if (anchor && anchor->IsDrawn()) {
+    return anchor->GetAnchorBoundsInScreen();
+  }
+  return AppMenuButton::GetAnchorBoundsInScreen();
+}
+#endif
+
 void BrowserAppMenuButton::ShowMenu(int run_types) {
   if (IsMenuShowing()) {
     return;
