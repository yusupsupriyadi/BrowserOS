diff --git a/chrome/browser/ui/accelerator_table.cc b/chrome/browser/ui/accelerator_table.cc
index 1a68ca92321945aa8e3f61755351f455f27cca73..ff4a0dde82d99eb898bdf4b5659a0c3b182b8677 100644
--- a/chrome/browser/ui/accelerator_table.cc
+++ b/chrome/browser/ui/accelerator_table.cc
@@ -15,6 +15,8 @@
 #include "build/branding_buildflags.h"
 #include "build/build_config.h"
 #include "chrome/app/chrome_command_ids.h"
+#include "chrome/browser/browseros/buildflags.h"
+#include "chrome/browser/browser_features.h"
 #include "chrome/browser/ui/tabs/features.h"
 #include "chrome/browser/ui/ui_features.h"
 #include "components/lens/buildflags.h"
@@ -346,6 +348,29 @@ std::vector<AcceleratorMapping> GetAcceleratorList() {
     }
 #endif
 
+    if (base::FeatureList::IsEnabled(features::kBrowserOsKeyboardShortcuts)) {
+      accelerators->push_back(
+          {ui::VKEY_K, ui::EF_SHIFT_DOWN | ui::EF_PLATFORM_ACCELERATOR,
+           IDC_SHOW_THIRD_PARTY_LLM_SIDE_PANEL});
+      accelerators->push_back(
+          {ui::VKEY_L, ui::EF_SHIFT_DOWN | ui::EF_PLATFORM_ACCELERATOR,
+           IDC_CYCLE_THIRD_PARTY_LLM_PROVIDER});
+      accelerators->push_back(
+          {ui::VKEY_A, ui::EF_ALT_DOWN, IDC_TOGGLE_BROWSEROS_AGENT});
+    }
+
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+    // GoatBrowser copies the page address on Ctrl+Shift+C, as Arc does.
+    // DevTools still gets the key while it has focus: its frontend handles
+    // it before browser accelerators.
+    for (AcceleratorMapping& mapping : *accelerators) {
+      if (mapping.keycode == ui::VKEY_C &&
+          mapping.modifiers == (ui::EF_SHIFT_DOWN | ui::EF_CONTROL_DOWN)) {
+        mapping.command_id = IDC_COPY_URL;
+      }
+    }
+#endif
+
     if (base::FeatureList::IsEnabled(features::kUIDebugTools)) {
       accelerators->insert(accelerators->begin(),
                            std::begin(kUIDebugAcceleratorMap),
