diff --git a/chrome/browser/picture_in_picture/auto_picture_in_picture_tab_helper.cc b/chrome/browser/picture_in_picture/auto_picture_in_picture_tab_helper.cc
index 359dba00ed10188be14ebf9464c8c3e1b8fc626b..81fec30c7e96ca864ebdc42236f79ca6c6a94ba7 100644
--- a/chrome/browser/picture_in_picture/auto_picture_in_picture_tab_helper.cc
+++ b/chrome/browser/picture_in_picture/auto_picture_in_picture_tab_helper.cc
@@ -10,6 +10,7 @@
 #include "base/time/clock.h"
 #include "base/time/default_tick_clock.h"
 #include "chrome/browser/browser_process.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/content_settings/host_content_settings_map_factory.h"
 #include "chrome/browser/media/media_engagement_service.h"  // nogncheck crbug.com/422038808
 #include "chrome/browser/media/webrtc/media_capture_devices_dispatcher.h"
@@ -758,6 +759,13 @@ bool AutoPictureInPictureTabHelper::WasRecentlyAudible() const {
 }
 
 bool AutoPictureInPictureTabHelper::MeetsMediaEngagementConditions() const {
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser offers auto picture-in-picture on every site, not only ones
+  // the person already watches a lot on. The content setting still applies:
+  // the first pop-out on a site asks to keep allowing it, and "Don't allow"
+  // in site settings turns it off.
+  return true;
+#else
   // Skip checking media engagement when content setting is set to allow.
   if (GetCurrentContentSetting() == CONTENT_SETTING_ALLOW) {
     return true;
@@ -786,6 +794,7 @@ bool AutoPictureInPictureTabHelper::MeetsMediaEngagementConditions() const {
 #endif
 
   return media_engagement_service_->HasHighEngagement(origin);
+#endif  // BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
 }
 
 ContentSetting AutoPictureInPictureTabHelper::GetCurrentContentSetting() const {
