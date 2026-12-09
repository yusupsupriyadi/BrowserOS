declare namespace chrome.browserOS {
  interface PrefObject {
    key: string
    type: string
    value: unknown
  }

  interface RequestAttentionOptions {
    /** Keep bouncing until BrowserOS is the active app. */
    critical?: boolean
  }

  function getPref(name: string, callback: (pref: PrefObject) => void): void

  /** Present from the BrowserOS build that adds the attention API. */
  function requestAttention(
    options: RequestAttentionOptions,
    callback: (requested: boolean) => void,
  ): void
  function cancelAttention(callback: () => void): void
  function setDockBadge(text: string, callback: (set: boolean) => void): void
  function setPref(
    name: string,
    value: unknown,
    pageId: string | undefined,
    callback: (set: boolean) => void,
  ): void

  /** GoatBrowser builds: opens the command bar over a window. */
  function showCommandBar(
    windowId: number | undefined,
    callback: (shown: boolean) => void,
  ): void
  /** GoatBrowser builds: what the omnibox would do with `text`, in a new tab. */
  function searchOrNavigate(
    text: string,
    windowId: number | undefined,
    callback: (tabId: number) => void,
  ): void
  /** GoatBrowser builds: tints a window's frame; "" clears the tint. */
  function setWindowAccent(
    windowId: number,
    color: string,
    callback: (applied: boolean) => void,
  ): void
  /** GoatBrowser builds: windows opened for links from other apps. */
  function getQuickLinkWindows(callback: (windowIds: number[]) => void): void
  /** GoatBrowser builds: collapses or expands a window's sidebar. */
  function toggleSidebar(
    windowId: number | undefined,
    callback: (toggled: boolean) => void,
  ): void
}
