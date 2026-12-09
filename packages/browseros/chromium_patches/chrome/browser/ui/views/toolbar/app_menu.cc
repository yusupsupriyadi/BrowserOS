diff --git a/chrome/browser/ui/views/toolbar/app_menu.cc b/chrome/browser/ui/views/toolbar/app_menu.cc
index 55f2bf12444057941ff396f6f4fea93187eda820..69293f3fec7dd96e8f998bdf03af34ccd242d49b 100644
--- a/chrome/browser/ui/views/toolbar/app_menu.cc
+++ b/chrome/browser/ui/views/toolbar/app_menu.cc
@@ -24,6 +24,7 @@
 #include "base/strings/utf_string_conversions.h"
 #include "build/branding_buildflags.h"
 #include "build/build_config.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/app/chrome_command_ids.h"
 #include "chrome/app/vector_icons/vector_icons.h"
 #include "chrome/browser/bookmarks/bookmark_merged_surface_service.h"
@@ -1135,9 +1136,15 @@ void AppMenu::RunMenu(views::MenuButtonController* host,
   UMA_HISTOGRAM_ENUMERATION("WrenchMenu.MenuAction", MENU_ACTION_MENU_OPENED,
                             LIMIT_MENU_ACTION);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // The menu opens from GoatBrowser's logo at the window's top left.
+  constexpr auto kAnchorPosition = views::MenuAnchorPosition::kTopLeft;
+#else
+  constexpr auto kAnchorPosition = views::MenuAnchorPosition::kTopRight;
+#endif
   menu_runner_->RunMenuAt(host->button()->GetWidget(), host,
                           host->button()->GetAnchorBoundsInScreen(),
-                          views::MenuAnchorPosition::kTopRight, source_type,
+                          kAnchorPosition, source_type,
                           /*native_view_for_gestures=*/gfx::NativeView(),
                           /*corners=*/std::nullopt,
                           "Chrome.AppMenu.MenuHostInitToNextFramePresented");
