diff --git a/chrome/browser/ui/color/chrome_color_mixers.cc b/chrome/browser/ui/color/chrome_color_mixers.cc
index 8432f4946834648a5f63ddee567ee63174e26b0f..9766bd01543983d9160ccef4d4c98c67e4e7fbf7 100644
--- a/chrome/browser/ui/color/chrome_color_mixers.cc
+++ b/chrome/browser/ui/color/chrome_color_mixers.cc
@@ -10,6 +10,7 @@
 #include "base/containers/fixed_flat_map.h"
 #include "base/functional/bind.h"
 #include "base/no_destructor.h"
+#include "chrome/browser/browseros/buildflags.h"
 #include "chrome/browser/ui/color/chrome_color_id.h"
 #include "chrome/browser/ui/color/chrome_color_mixer.h"
 #include "chrome/browser/ui/color/chrome_color_provider_utils.h"
@@ -24,6 +25,11 @@
 #include "chrome/browser/ui/color/product_specifications_color_mixer.h"
 #include "chrome/browser/ui/color/tab_strip_color_mixer.h"
 #include "ui/color/color_provider_utils.h"
+#include "ui/color/color_id.h"
+#include "ui/color/color_mixer.h"
+#include "ui/color/color_provider.h"
+#include "ui/color/color_provider_key.h"
+#include "ui/color/color_recipe.h"
 
 namespace {
 
@@ -65,6 +71,61 @@ bool ChromeColorProviderUtilsCallbacks::ColorIdToCSSColorId(
 // .inc file serves to undefine the macros the first inclusion defined.
 #include "ui/color/color_id_map_macros.inc"
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+// GoatBrowser's light window: warm stone frame and toolbar, a near-white page
+// card, ink and muted text. Dark mode keeps the generated colours.
+void AddGoatBrowserColorMixer(ui::ColorProvider* provider,
+                              const ui::ColorProviderKey& key) {
+  if (key.color_mode == ui::ColorProviderKey::ColorMode::kDark) {
+    return;
+  }
+  constexpr SkColor kStone = SkColorSetRGB(0xEF, 0xEC, 0xE5);
+  constexpr SkColor kCard = SkColorSetRGB(0xFF, 0xFD, 0xF9);
+  constexpr SkColor kInk = SkColorSetRGB(0x2B, 0x2A, 0x27);
+  constexpr SkColor kMuted = SkColorSetRGB(0x68, 0x63, 0x58);
+  constexpr SkColor kHover = SkColorSetRGB(0xE7, 0xE3, 0xDA);
+  constexpr SkColor kDivider = SkColorSetRGB(0xDD, 0xD8, 0xCD);
+
+  ui::ColorMixer& mixer = provider->AddMixer();
+  mixer[ui::kColorFrameActive] = {kStone};
+  mixer[ui::kColorFrameInactive] = {kStone};
+  mixer[kColorToolbar] = {kStone};
+  mixer[kColorToolbarContentAreaSeparator] = {kStone};
+  mixer[kColorToolbarTopSeparatorFrameActive] = {kStone};
+  mixer[kColorToolbarTopSeparatorFrameInactive] = {kStone};
+  mixer[kColorToolbarSeparator] = {kDivider};
+  mixer[kColorToolbarSeparatorDefault] = {kDivider};
+  mixer[kColorToolbarButtonIcon] = {kInk};
+  mixer[kColorToolbarButtonIconDefault] = {kInk};
+  mixer[kColorToolbarButtonIconHovered] = {kInk};
+  mixer[kColorToolbarButtonIconPressed] = {kInk};
+  mixer[kColorToolbarButtonIconInactive] = {kMuted};
+  mixer[kColorToolbarButtonIconDisabled] = {kMuted};
+  mixer[kColorToolbarText] = {kInk};
+  mixer[kColorToolbarTextDefault] = {kInk};
+  mixer[kColorToolbarTextDisabled] = {kMuted};
+  mixer[kColorToolbarTextDisabledDefault] = {kMuted};
+  mixer[kColorToolbarInkDropHover] = {kHover};
+  mixer[kColorTabBackgroundActiveFrameActive] = {kCard};
+  mixer[kColorTabBackgroundActiveFrameInactive] = {kCard};
+  mixer[kColorTabBackgroundInactiveFrameActive] = {kStone};
+  mixer[kColorTabBackgroundInactiveFrameInactive] = {kStone};
+  mixer[kColorTabBackgroundInactiveHoverFrameActive] = {kHover};
+  mixer[kColorTabBackgroundInactiveHoverFrameInactive] = {kHover};
+  mixer[kColorTabForegroundActiveFrameActive] = {kInk};
+  mixer[kColorTabForegroundActiveFrameInactive] = {kInk};
+  mixer[kColorTabForegroundInactiveFrameActive] = {kMuted};
+  mixer[kColorTabForegroundInactiveFrameInactive] = {kMuted};
+  mixer[kColorTabDividerFrameActive] = {kDivider};
+  mixer[kColorTabDividerFrameInactive] = {kDivider};
+  mixer[kColorLocationBarBackground] = {kStone};
+  mixer[kColorLocationBarBackgroundHovered] = {kHover};
+  mixer[kColorOmniboxText] = {kInk};
+  mixer[kColorOmniboxTextDimmed] = {kMuted};
+  mixer[kColorOmniboxResultsBackground] = {kCard};
+}
+#endif
+
 }  // namespace
 
 void AddChromeColorMixers(ui::ColorProvider* provider,
@@ -88,6 +149,10 @@ void AddChromeColorMixers(ui::ColorProvider* provider,
   // Must be the last one in order to override other mixer colors.
   AddNativeChromeColorMixer(provider, key);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  AddGoatBrowserColorMixer(provider, key);
+#endif
+
   if (key.custom_theme) {
     key.custom_theme->AddColorMixers(provider, key);
   }
