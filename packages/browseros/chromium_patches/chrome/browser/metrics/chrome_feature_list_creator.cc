diff --git a/chrome/browser/metrics/chrome_feature_list_creator.cc b/chrome/browser/metrics/chrome_feature_list_creator.cc
index 90e572fe4efe1baa00ca8218dbcb3a5d0ad36ddb..6ff57aa5b8dfbbd8fd7f3a7857f05c3f050b33bf 100644
--- a/chrome/browser/metrics/chrome_feature_list_creator.cc
+++ b/chrome/browser/metrics/chrome_feature_list_creator.cc
@@ -16,6 +16,7 @@
 #include "base/time/time.h"
 #include "base/trace_event/trace_event.h"
 #include "chrome/browser/about_flags.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/devtools/features.h"
 #include "chrome/browser/enterprise/browser_management/management_service_factory.h"
 #include "chrome/browser/first_run/first_run.h"
@@ -39,6 +40,7 @@
 #include "content/public/common/content_switches.h"
 #include "services/network/public/cpp/network_switches.h"
 #include "services/network/public/cpp/shared_url_loader_factory.h"
+#include "third_party/blink/public/common/features.h"
 #include "ui/base/resource/resource_bundle.h"
 
 #if BUILDFLAG(IS_WIN)
@@ -236,13 +238,24 @@ void ChromeFeatureListCreator::SetUpFieldTrials() {
       about_flags::RegisterAllFeatureVariationParameters(&flags_storage,
                                                          feature_list.get());
 
+  std::vector<base::FeatureList::FeatureOverrideInfo> extra_overrides =
+      content::GetSwitchDependentFeatureOverrides(
+          *base::CommandLine::ForCurrentProcess());
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser moves a playing video into picture-in-picture when its tab is
+  // left, on any site, not only sites that register for it. Extra overrides
+  // lose to --enable/--disable-features and chrome://flags, so the flag still
+  // turns it off.
+  extra_overrides.emplace_back(
+      std::cref(blink::features::kBrowserInitiatedAutomaticPictureInPicture),
+      base::FeatureList::OVERRIDE_ENABLE_FEATURE);
+#endif
+
   variations::VariationsService* variations_service =
       metrics_services_manager_->GetVariationsService();
   variations_service->SetUpFieldTrials(
-      variation_ids,
-      content::GetSwitchDependentFeatureOverrides(
-          *base::CommandLine::ForCurrentProcess()),
-      std::move(feature_list), browser_field_trials_.get());
+      variation_ids, extra_overrides, std::move(feature_list),
+      browser_field_trials_.get());
   variations::InitCrashKeys();
 }
 
