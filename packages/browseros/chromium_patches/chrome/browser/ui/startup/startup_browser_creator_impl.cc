diff --git a/chrome/browser/ui/startup/startup_browser_creator_impl.cc b/chrome/browser/ui/startup/startup_browser_creator_impl.cc
index 7eab8f7d297ca7b7b4a7d2bd4a5d988613064aba..de4f8e50f5d0039dfa12396351133819d5cc5a11 100644
--- a/chrome/browser/ui/startup/startup_browser_creator_impl.cc
+++ b/chrome/browser/ui/startup/startup_browser_creator_impl.cc
@@ -4,6 +4,11 @@
 
 #include "chrome/browser/ui/startup/startup_browser_creator_impl.h"
 
+#include "chrome/browser/browseros/buildflags.h"
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+#include "chrome/browser/ui/goat/goat_browser.h"
+#endif
+
 #include <stddef.h>
 
 #include <algorithm>
@@ -539,6 +544,22 @@ void StartupBrowserCreatorImpl::DetermineURLsAndLaunch(
       is_post_crash_launch, promotions_enabled, whats_new_enabled);
   StartupTabs tabs = std::move(result.tabs);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // Links handed over by another app while GoatBrowser runs go to a
+  // quick-link window or, by the person's link rules, into a space.
+  if (process_startup == chrome::startup::IsProcessStartup::kNo &&
+      result.launch_result == LaunchResult::kWithGivenUrls &&
+      !command_line_->HasSwitch(switches::kOpenInNewWindow)) {
+    std::vector<GURL> urls;
+    for (const StartupTab& tab : tabs) {
+      urls.push_back(tab.url);
+    }
+    if (goat::OpenExternalUrls(profile_, urls)) {
+      return;
+    }
+  }
+#endif
+
   // Return immediately if we start an async restore, since the remainder of
   // that process is self-contained.
   if (MaybeAsyncRestore(tabs, process_startup, is_post_crash_launch)) {
