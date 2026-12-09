diff --git a/ui/views/win/hwnd_message_handler.cc b/ui/views/win/hwnd_message_handler.cc
index 42fd0087319f0ce9a15b327b52403607e08d092a..f09a585f920d3333c078a82334ba6be54e4ec148 100644
--- a/ui/views/win/hwnd_message_handler.cc
+++ b/ui/views/win/hwnd_message_handler.cc
@@ -1147,7 +1147,10 @@ void HWNDMessageHandler::SizeConstraintsChanged() {
   //   allowing ui::GetResizableFrameThickness() to be used consistently when
   //   removing the visible system frame.
   const bool had_caption_on_init = window_style() & WS_CAPTION;
-  const bool can_resize = !is_translucent_ && delegate_->CanResize();
+  // A translucent window created with a caption (GoatBrowser's backdrop)
+  // keeps its frame and stays resizable.
+  const bool can_resize =
+      (!is_translucent_ || had_caption_on_init) && delegate_->CanResize();
   const bool can_maximize = can_resize && delegate_->CanMaximize();
 
   auto set_style_func = [&style](LONG bit, bool should_set) {
