diff --git a/chrome/browser/ui/views/frame/goat_spaces_strip_view.cc b/chrome/browser/ui/views/frame/goat_spaces_strip_view.cc
new file mode 100644
index 0000000000000000000000000000000000000000..7baadfb301e356d0e8e32c8c617a2f1f74c2afc1
--- /dev/null
+++ b/chrome/browser/ui/views/frame/goat_spaces_strip_view.cc
@@ -0,0 +1,89 @@
+// Copyright 2026 The Chromium Authors
+// Use of this source code is governed by a BSD-style license that can be
+// found in the LICENSE file.
+
+#include "chrome/browser/ui/views/frame/goat_spaces_strip_view.h"
+
+#include "base/functional/callback_helpers.h"
+#include "chrome/browser/browseros/core/browseros_constants.h"
+#include "chrome/browser/extensions/extension_view_host.h"
+#include "chrome/browser/extensions/extension_view_host_factory.h"
+#include "chrome/browser/profiles/profile.h"
+#include "chrome/browser/ui/views/extensions/extension_view_views.h"
+#include "chrome/browser/ui/views/frame/browser_view.h"
+#include "content/public/browser/web_contents.h"
+#include "extensions/common/extension.h"
+#include "ui/base/metadata/metadata_impl_macros.h"
+#include "ui/views/layout/fill_layout.h"
+
+namespace {
+// The sidebar page of the bundled app, told that the browser draws the header.
+constexpr char kSpacesPage[] = "sidepanel.html?host=strip";
+}  // namespace
+
+GoatSpacesStripView::GoatSpacesStripView(BrowserView* browser_view)
+    : browser_view_(browser_view) {
+  SetLayoutManager(std::make_unique<views::FillLayout>());
+  auto* registry =
+      extensions::ExtensionRegistry::Get(browser_view_->GetProfile());
+  registry_observation_.Observe(registry);
+  if (const extensions::Extension* extension =
+          registry->enabled_extensions().GetByID(
+              browseros::kBrowserClawExtensionId)) {
+    ShowPage(*extension);
+  }
+}
+
+GoatSpacesStripView::~GoatSpacesStripView() {
+  ClearPage();
+}
+
+void GoatSpacesStripView::OnExtensionLoaded(
+    content::BrowserContext* browser_context,
+    const extensions::Extension* extension) {
+  if (extension->id() == browseros::kBrowserClawExtensionId) {
+    ShowPage(*extension);
+  }
+}
+
+void GoatSpacesStripView::OnExtensionUnloaded(
+    content::BrowserContext* browser_context,
+    const extensions::Extension* extension,
+    extensions::UnloadedExtensionReason reason) {
+  if (extension->id() == browseros::kBrowserClawExtensionId) {
+    ClearPage();
+  }
+}
+
+void GoatSpacesStripView::ShowPage(const extensions::Extension& extension) {
+  ClearPage();
+  host_ = extensions::ExtensionViewHostFactory::CreateSidePanelHost(
+      extension, extension.ResolveExtensionURL(kSpacesPage),
+      browser_view_->browser(), /*tab_interface=*/nullptr);
+  if (!host_) {
+    return;
+  }
+  // The page leaves its background clear, so the sidebar shows the window's
+  // own colour (a space's tint, or the Windows backdrop) and blends with the
+  // frame around it.
+  host_->host_contents()->SetPageBaseBackgroundColor(SK_ColorTRANSPARENT);
+  // The page keeps itself open; ignore window.close().
+  host_->SetCloseHandler(base::DoNothing());
+  page_ = AddChildView(
+      std::make_unique<ExtensionViewViews>(browser_view_->GetProfile(),
+                                           host_.get()));
+  InvalidateLayout();
+}
+
+void GoatSpacesStripView::ClearPage() {
+  // The view points at the host, so it goes first.
+  if (page_) {
+    ExtensionViewViews* page = page_.get();
+    page_ = nullptr;
+    RemoveChildViewT(page);
+  }
+  host_.reset();
+}
+
+BEGIN_METADATA(GoatSpacesStripView)
+END_METADATA
