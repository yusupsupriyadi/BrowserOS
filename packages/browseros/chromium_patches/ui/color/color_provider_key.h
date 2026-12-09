diff --git a/ui/color/color_provider_key.h b/ui/color/color_provider_key.h
index 3f9d622ba75300ae6a3591847823a89ab0ff20d1..02ed84922655fe8c5cd05966873a41aa6b2042e7 100644
--- a/ui/color/color_provider_key.h
+++ b/ui/color/color_provider_key.h
@@ -143,6 +143,10 @@ struct COMPONENT_EXPORT(COLOR_PROVIDER_KEY) ColorProviderKey {
   UserColorSource user_color_source = UserColorSource::kAccent;
   std::optional<SkColor> user_color = std::nullopt;
   std::optional<SchemeVariant> scheme_variant = std::nullopt;
+  // GoatBrowser: a window's space colour, blended into its frame by the
+  // GoatBrowser colour mixer. Kept apart from |user_color|, which carries
+  // the profile's theme seed.
+  std::optional<SkColor> goat_window_accent = std::nullopt;
   scoped_refptr<ThemeInitializerSupplier> custom_theme = nullptr;
   // Only dereferenced when populating the ColorMixer. After that, used to
   // compare addresses during lookup.
@@ -163,23 +167,27 @@ struct COMPONENT_EXPORT(COLOR_PROVIDER_KEY) ColorProviderKey {
 #if BUILDFLAG(IS_ANDROID)
     return std::tie(color_mode, contrast_mode, forced_colors, system_theme,
                     frame_type, frame_style, user_color_source, user_color,
-                    scheme_variant, custom_theme, lhs_app_controller,
+                    scheme_variant, goat_window_accent, custom_theme,
+                    lhs_app_controller,
                     system_theme_version, context_hash) ==
            std::tie(other.color_mode, other.contrast_mode, other.forced_colors,
                     other.system_theme, other.frame_type, other.frame_style,
                     other.user_color_source, other.user_color,
-                    other.scheme_variant, other.custom_theme,
+                    other.scheme_variant, other.goat_window_accent,
+                    other.custom_theme,
                     rhs_app_controller, other.system_theme_version,
                     other.context_hash);
 #else
     return std::tie(color_mode, contrast_mode, forced_colors, system_theme,
                     frame_type, frame_style, user_color_source, user_color,
-                    scheme_variant, custom_theme, lhs_app_controller,
+                    scheme_variant, goat_window_accent, custom_theme,
+                    lhs_app_controller,
                     system_theme_version) ==
            std::tie(other.color_mode, other.contrast_mode, other.forced_colors,
                     other.system_theme, other.frame_type, other.frame_style,
                     other.user_color_source, other.user_color,
-                    other.scheme_variant, other.custom_theme,
+                    other.scheme_variant, other.goat_window_accent,
+                    other.custom_theme,
                     rhs_app_controller, other.system_theme_version);
 #endif
   }
@@ -190,23 +198,27 @@ struct COMPONENT_EXPORT(COLOR_PROVIDER_KEY) ColorProviderKey {
 #if BUILDFLAG(IS_ANDROID)
     return std::tie(color_mode, contrast_mode, forced_colors, system_theme,
                     frame_type, frame_style, user_color_source, user_color,
-                    scheme_variant, custom_theme, lhs_app_controller,
+                    scheme_variant, goat_window_accent, custom_theme,
+                    lhs_app_controller,
                     system_theme_version, context_hash) <
            std::tie(other.color_mode, other.contrast_mode, other.forced_colors,
                     other.system_theme, other.frame_type, other.frame_style,
                     other.user_color_source, other.user_color,
-                    other.scheme_variant, other.custom_theme,
+                    other.scheme_variant, other.goat_window_accent,
+                    other.custom_theme,
                     rhs_app_controller, other.system_theme_version,
                     other.context_hash);
 #else
     return std::tie(color_mode, contrast_mode, forced_colors, system_theme,
                     frame_type, frame_style, user_color_source, user_color,
-                    scheme_variant, custom_theme, lhs_app_controller,
+                    scheme_variant, goat_window_accent, custom_theme,
+                    lhs_app_controller,
                     system_theme_version) <
            std::tie(other.color_mode, other.contrast_mode, other.forced_colors,
                     other.system_theme, other.frame_type, other.frame_style,
                     other.user_color_source, other.user_color,
-                    other.scheme_variant, other.custom_theme,
+                    other.scheme_variant, other.goat_window_accent,
+                    other.custom_theme,
                     rhs_app_controller, other.system_theme_version);
 #endif
   }
