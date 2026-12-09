diff --git a/chrome/browser/ui/views/toolbar/split_tabs_button.cc b/chrome/browser/ui/views/toolbar/split_tabs_button.cc
index aba398bb949c440739e2834f24ff204c58ed536c..476a5a89764e268dbb22fe9ab711aca01494dd26 100644
--- a/chrome/browser/ui/views/toolbar/split_tabs_button.cc
+++ b/chrome/browser/ui/views/toolbar/split_tabs_button.cc
@@ -12,6 +12,7 @@
 #include "base/containers/fixed_flat_map.h"
 #include "base/i18n/rtl.h"
 #include "chrome/app/vector_icons/vector_icons.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/profiles/profile.h"
 #include "chrome/browser/ui/actions/chrome_action_id.h"
 #include "chrome/browser/ui/browser_commands.h"
@@ -200,7 +201,13 @@ void SplitTabsToolbarButton::UpdateButtonVisibility() {
   const bool is_active_tab_in_split = IsActiveTabInSplit();
   UpdateButtonIcon();
   UpdateStatusIndicator(is_active_tab_in_split);
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  // GoatBrowser shows the button only while the active tab is split, so the
+  // split can still be ended from the toolbar.
+  SetVisible(is_active_tab_in_split);
+#else
   SetVisible(pin_state_.GetValue() || is_active_tab_in_split);
+#endif
   UpdateAccessibilityRole(is_active_tab_in_split);
   UpdateAccessibilityLabel(is_active_tab_in_split);
   MaybeAbortIndirectAccessIPH();
