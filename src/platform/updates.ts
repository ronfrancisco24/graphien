/**
 * App updates from GitHub Releases (tauri-plugin-updater). Every update is
 * checked against the public key in tauri.conf.json before it installs.
 * Desktop only; in a browser there is never an update.
 */
import { isTauri } from ".";
import { flushAll } from "./flush";

export interface AvailableUpdate {
  version: string;
  notes: string | undefined;
  /** Downloads, verifies and installs, then restarts the app. */
  install(onProgress?: (fraction: number | null) => void): Promise<void>;
}

export async function checkForUpdate(): Promise<AvailableUpdate | null> {
  if (!isTauri()) return null;
  const { check } = await import("@tauri-apps/plugin-updater");
  const update = await check();
  if (!update) return null;
  return {
    version: update.version,
    notes: update.body,
    async install(onProgress) {
      // Save open work first: installing closes the app (immediately on Windows).
      await flushAll();
      let total = 0;
      let done = 0;
      await update.downloadAndInstall((e) => {
        if (e.event === "Started") total = e.data.contentLength ?? 0;
        if (e.event === "Progress") done += e.data.chunkLength;
        onProgress?.(total ? done / total : null);
      });
      const { relaunch } = await import("@tauri-apps/plugin-process");
      await relaunch();
    },
  };
}
