// GSD Pi Config - Cross-platform confirmation dialog
//
// `window.confirm()` must not be used in the desktop build. Tauri replaces it
// with an async shim:
//
//     async function (msg) { return await invoke("plugin:dialog|confirm", ...) }
//
// That has two consequences on desktop:
//
//   1. It returns a Promise, and a Promise is always truthy. So the common
//      `if (!confirm(...)) return;` guard never returns early, and
//      `const ok = confirm(...); if (!ok) ...` never takes the false branch.
//      Every such guard silently passes — including the ones protecting
//      destructive deletes.
//   2. The command it invokes (`plugin:dialog|confirm`) is not a registered
//      command in tauri-plugin-dialog v2 (only `message`, `open` and `save`
//      are), so the promise rejects with an ACL error regardless.
//
// This helper routes to the real native dialog on desktop and to the genuine
// browser `window.confirm` on web, and is `await`-able on both.

import { isWebPlatform } from "../platform";

/**
 * Ask the user to confirm an action.
 *
 * @param message Question to show.
 * @param title Dialog title (desktop only; browsers do not allow one).
 * @returns true when the user accepted.
 */
export async function confirmDialog(
  message: string,
  title = "GSD Pi Config",
): Promise<boolean> {
  if (isWebPlatform()) {
    return window.confirm(message);
  }
  const { confirm } = await import("@tauri-apps/plugin-dialog");
  return confirm(message, { title, kind: "warning" });
}
