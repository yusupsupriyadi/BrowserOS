diff --git a/chrome/browser/ui/views/frame/browser_widget.cc b/chrome/browser/ui/views/frame/browser_widget.cc
index a335e2d5ccd0e9d54b0335d58642f4440b22b992..2d131139d8861ea93aa604c94a2c8d1be3f47a0e 100644
--- a/chrome/browser/ui/views/frame/browser_widget.cc
+++ b/chrome/browser/ui/views/frame/browser_widget.cc
@@ -484,6 +484,13 @@ void BrowserWidget::OnNativeThemeUpdated(ui::NativeTheme* observed_theme) {
   UserChangedTheme(BrowserThemeChangeType::kNativeTheme);
 }
 
+void BrowserWidget::SetGoatWindowAccent(std::optional<SkColor> accent) {
+  if (accent != goat_window_accent_) {
+    goat_window_accent_ = accent;
+    ScheduleThemeChanged();
+  }
+}
+
 ui::ColorProviderKey BrowserWidget::GetColorProviderKey() const {
   auto key = Widget::GetColorProviderKey();
 
@@ -503,6 +510,7 @@ ui::ColorProviderKey BrowserWidget::GetColorProviderKey() const {
     key.user_color = user_color_override().value();
     key.user_color_source = ui::ColorProviderKey::UserColorSource::kAccent;
   }
+  key.goat_window_accent = goat_window_accent_;
 
   // Apply BrowserWidget overrides:
   key.app_controller =
