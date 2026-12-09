diff --git a/chrome/browser/ui/views/frame/goat_spaces_strip_view.h b/chrome/browser/ui/views/frame/goat_spaces_strip_view.h
new file mode 100644
index 0000000000000000000000000000000000000000..78cf2b824c84ee4b033cd272ab02fc516c3486f5
--- /dev/null
+++ b/chrome/browser/ui/views/frame/goat_spaces_strip_view.h
@@ -0,0 +1,56 @@
+// Copyright 2026 The Chromium Authors
+// Use of this source code is governed by a BSD-style license that can be
+// found in the LICENSE file.
+
+#ifndef CHROME_BROWSER_UI_VIEWS_FRAME_GOAT_SPACES_STRIP_VIEW_H_
+#define CHROME_BROWSER_UI_VIEWS_FRAME_GOAT_SPACES_STRIP_VIEW_H_
+
+#include <memory>
+
+#include "base/memory/raw_ptr.h"
+#include "base/scoped_observation.h"
+#include "extensions/browser/extension_registry.h"
+#include "extensions/browser/extension_registry_observer.h"
+#include "ui/base/metadata/metadata_header_macros.h"
+#include "ui/views/view.h"
+
+class BrowserView;
+class ExtensionViewViews;
+
+namespace extensions {
+class ExtensionViewHost;
+}
+
+// GoatBrowser's tab list: the bundled app's Spaces sidebar page, shown in the
+// vertical tab strip in place of the native tab rows. The tab model is
+// unchanged; the page drives it through the tabs and tabGroups APIs.
+class GoatSpacesStripView : public views::View,
+                            public extensions::ExtensionRegistryObserver {
+  METADATA_HEADER(GoatSpacesStripView, views::View)
+
+ public:
+  explicit GoatSpacesStripView(BrowserView* browser_view);
+  GoatSpacesStripView(const GoatSpacesStripView&) = delete;
+  GoatSpacesStripView& operator=(const GoatSpacesStripView&) = delete;
+  ~GoatSpacesStripView() override;
+
+  // extensions::ExtensionRegistryObserver:
+  void OnExtensionLoaded(content::BrowserContext* browser_context,
+                         const extensions::Extension* extension) override;
+  void OnExtensionUnloaded(content::BrowserContext* browser_context,
+                           const extensions::Extension* extension,
+                           extensions::UnloadedExtensionReason reason) override;
+
+ private:
+  void ShowPage(const extensions::Extension& extension);
+  void ClearPage();
+
+  raw_ptr<BrowserView> browser_view_;
+  std::unique_ptr<extensions::ExtensionViewHost> host_;
+  raw_ptr<ExtensionViewViews> page_ = nullptr;
+  base::ScopedObservation<extensions::ExtensionRegistry,
+                          extensions::ExtensionRegistryObserver>
+      registry_observation_{this};
+};
+
+#endif  // CHROME_BROWSER_UI_VIEWS_FRAME_GOAT_SPACES_STRIP_VIEW_H_
