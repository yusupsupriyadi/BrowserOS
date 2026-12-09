diff --git a/chrome/browser/ui/views/frame/browser_widget.cc b/chrome/browser/ui/views/frame/browser_widget.cc
index a335e2d5ccd0e9d54b0335d58642f4440b22b992..4af5811d27313ac1de69f1a642203604935c5138 100644
--- a/chrome/browser/ui/views/frame/browser_widget.cc
+++ b/chrome/browser/ui/views/frame/browser_widget.cc
@@ -12,6 +12,7 @@
 #include "base/metrics/user_metrics.h"
 #include "build/build_config.h"
 #include "chrome/browser/app_mode/app_mode_utils.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/profiles/profile.h"
 #include "chrome/browser/themes/custom_theme_supplier.h"
 #include "chrome/browser/themes/theme_service.h"
@@ -34,6 +35,10 @@
 #include "chrome/browser/ui/views/frame/top_container_view.h"
 #include "chrome/browser/ui/web_applications/app_browser_controller.h"
 #include "chrome/common/chrome_switches.h"
+
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+#include "chrome/browser/ui/goat/goat_browser.h"
+#endif
 #include "ui/base/hit_test.h"
 #include "ui/base/mojom/menu_source_type.mojom-forward.h"
 #include "ui/base/mojom/window_show_state.mojom.h"
@@ -217,8 +222,27 @@ void BrowserWidget::InitBrowserWidget() {
     }
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // With the backdrop switch on, a normal window is translucent so the
+  // Windows 11 backdrop shows through its frame surfaces.
+  const bool goat_backdrop =
+      browser_view_->browser()->GetType() ==
+          BrowserWindowInterface::TYPE_NORMAL &&
+      goat::BackdropEnabledForSession(browser_view_->browser()->GetProfile());
+  if (goat_backdrop) {
+    params.opacity = views::Widget::InitParams::WindowOpacity::kTranslucent;
+  }
+#endif
+
   Init(std::move(params));
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  if (goat_backdrop) {
+    goat::ApplyWindowBackdrop(
+        this, GetColorMode() == ui::ColorProviderKey::ColorMode::kDark);
+  }
+#endif
+
   if (auto* const glass_frame_service = GlassFrameService::GetInstance()) {
     glass_frame_subscription_ =
         glass_frame_service->RegisterGlassFrameEligibilityChangedCallback(
@@ -270,6 +294,11 @@ bool BrowserWidget::HandleKeyboardEvent(
 }
 
 void BrowserWidget::UserChangedTheme(BrowserThemeChangeType theme_change_type) {
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Light or dark mode may have changed; the backdrop follows it.
+  goat::ApplyWindowBackdrop(
+      this, GetColorMode() == ui::ColorProviderKey::ColorMode::kDark);
+#endif
   if (base::FeatureList::IsEnabled(features::kThemeChangeOptimization)) {
     ResetLastColorProviderKey();
   }
@@ -484,6 +513,13 @@ void BrowserWidget::OnNativeThemeUpdated(ui::NativeTheme* observed_theme) {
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
 
@@ -503,6 +539,7 @@ ui::ColorProviderKey BrowserWidget::GetColorProviderKey() const {
     key.user_color = user_color_override().value();
     key.user_color_source = ui::ColorProviderKey::UserColorSource::kAccent;
   }
+  key.goat_window_accent = goat_window_accent_;
 
   // Apply BrowserWidget overrides:
   key.app_controller =
@@ -533,6 +570,14 @@ ui::ColorProviderKey BrowserWidget::GetColorProviderKey() const {
     }
   }
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // A translucent GoatBrowser window shows the backdrop: its colour mixer
+  // keeps the frame surfaces see-through for the glass frame style.
+  if (goat::IsBackdropWindow(this)) {
+    key.frame_style = ui::ColorProviderKey::FrameStyle::kGlass;
+  }
+#endif
+
   return key;
 }
 
