diff --git a/chrome/browser/ui/color/chrome_color_mixers.cc b/chrome/browser/ui/color/chrome_color_mixers.cc
index 8432f4946834648a5f63ddee567ee63174e26b0f..4366f0432f63d3fdd7582226b0a96f01a4f66bd0 100644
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
@@ -24,6 +25,12 @@
 #include "chrome/browser/ui/color/product_specifications_color_mixer.h"
 #include "chrome/browser/ui/color/tab_strip_color_mixer.h"
 #include "ui/color/color_provider_utils.h"
+#include "ui/color/color_id.h"
+#include "ui/color/color_mixer.h"
+#include "ui/color/color_provider.h"
+#include "ui/color/color_provider_key.h"
+#include "ui/color/color_recipe.h"
+#include "ui/gfx/color_utils.h"
 
 namespace {
 
@@ -65,6 +72,108 @@ bool ChromeColorProviderUtilsCallbacks::ColorIdToCSSColorId(
 // .inc file serves to undefine the macros the first inclusion defined.
 #include "ui/color/color_id_map_macros.inc"
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+// GoatBrowser's window: warm stone frame and toolbar, a page card, ink and
+// muted text, from its stone palette (FigCraft page 07) in light and dark.
+struct GoatPalette {
+  SkColor stone;
+  SkColor card;
+  SkColor ink;
+  SkColor muted;
+  SkColor hover;
+  SkColor divider;
+};
+
+constexpr GoatPalette kGoatLight = {
+    SkColorSetRGB(0xEF, 0xEC, 0xE5), SkColorSetRGB(0xFF, 0xFD, 0xF9),
+    SkColorSetRGB(0x2B, 0x2A, 0x27), SkColorSetRGB(0x68, 0x63, 0x58),
+    SkColorSetRGB(0xE7, 0xE3, 0xDA), SkColorSetRGB(0xDD, 0xD8, 0xCD)};
+
+constexpr GoatPalette kGoatDark = {
+    SkColorSetRGB(0x1E, 0x1D, 0x1A), SkColorSetRGB(0x28, 0x27, 0x24),
+    SkColorSetRGB(0xED, 0xEA, 0xE3), SkColorSetRGB(0xA9, 0xA3, 0x97),
+    SkColorSetRGB(0x33, 0x31, 0x2D), SkColorSetRGB(0x3A, 0x38, 0x33)};
+
+void AddGoatBrowserColorMixer(ui::ColorProvider* provider,
+                              const ui::ColorProviderKey& key) {
+  // High Contrast themes keep the system's colours.
+  if (key.forced_colors != ui::ColorProviderKey::ForcedColors::kNone) {
+    return;
+  }
+  const bool dark = key.color_mode == ui::ColorProviderKey::ColorMode::kDark;
+  const GoatPalette& palette = dark ? kGoatDark : kGoatLight;
+  SkColor kStone = palette.stone;
+  SkColor kHover = palette.hover;
+  const SkColor kCard = palette.card;
+  const SkColor kInk = palette.ink;
+  SkColor kMuted = palette.muted;
+  const SkColor kDivider = palette.divider;
+
+  // A space's colour reaches the window as its goat_window_accent (set per
+  // window by the GoatBrowser app). It tints the frame surfaces lightly and the page
+  // card stays neutral. Muted text moves one step towards ink on a tint so it
+  // keeps 4.5:1 on every preset colour, light and dark.
+  if (key.goat_window_accent.has_value()) {
+    const float share = dark ? 0.16f : 0.12f;
+    kStone = color_utils::AlphaBlend(*key.goat_window_accent, kStone, share);
+    kHover = color_utils::AlphaBlend(*key.goat_window_accent, kHover, share);
+    kMuted = dark ? SkColorSetRGB(0xB3, 0xAD, 0xA1)
+                  : SkColorSetRGB(0x57, 0x52, 0x4A);
+  }
+
+  // A translucent window (the backdrop switch) shows the Windows backdrop
+  // through every frame surface. They stay fully clear, space colour
+  // included: the titlebar and the sidebar overlap at the top left, so any
+  // tint there would be drawn twice.
+  SkColor toolbar = kStone;
+  SkColor location_bar = kStone;
+  if (key.frame_style == ui::ColorProviderKey::FrameStyle::kGlass) {
+    kStone = SK_ColorTRANSPARENT;
+    kHover = SkColorSetA(kInk, 0x14);
+    toolbar = SK_ColorTRANSPARENT;
+    location_bar = SK_ColorTRANSPARENT;
+  }
+
+  ui::ColorMixer& mixer = provider->AddMixer();
+  mixer[ui::kColorFrameActive] = {kStone};
+  mixer[ui::kColorFrameInactive] = {kStone};
+  mixer[kColorToolbar] = {toolbar};
+  mixer[kColorToolbarContentAreaSeparator] = {toolbar};
+  mixer[kColorToolbarTopSeparatorFrameActive] = {toolbar};
+  mixer[kColorToolbarTopSeparatorFrameInactive] = {toolbar};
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
+  mixer[kColorLocationBarBackground] = {location_bar};
+  mixer[kColorLocationBarBackgroundHovered] = {kHover};
+  mixer[kColorOmniboxText] = {kInk};
+  mixer[kColorOmniboxTextDimmed] = {kMuted};
+  mixer[kColorOmniboxResultsBackground] = {kCard};
+}
+#endif
+
 }  // namespace
 
 void AddChromeColorMixers(ui::ColorProvider* provider,
@@ -88,6 +197,10 @@ void AddChromeColorMixers(ui::ColorProvider* provider,
   // Must be the last one in order to override other mixer colors.
   AddNativeChromeColorMixer(provider, key);
 
+#if BUILDFLAG(BROWSEROS_PRODUCT_GOATBROWSER)
+  AddGoatBrowserColorMixer(provider, key);
+#endif
+
   if (key.custom_theme) {
     key.custom_theme->AddColorMixers(provider, key);
   }
