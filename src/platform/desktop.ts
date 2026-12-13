/** Desktop-only integration with the Rust side (src-tauri/src/desktop.rs). */
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { flushAll } from "./flush";

/** Listens for tray/window events. Returns a function that stops listening. */
export async function listenDesktopEvents(navigate: (path: string) => void): Promise<() => void> {
  const unlisteners = await Promise.all([
    listen<string>("navigate", (e) => navigate(e.payload)),
    listen("flush", () => void flushAll()),
    listen("quit-requested", async () => {
      await flushAll();
      await invoke("quit_app");
    }),
  ]);
  return () => unlisteners.forEach((u) => u());
}

export const desktop = {
  setCloseToTray: (enabled: boolean) => invoke<void>("set_close_to_tray", { enabled }),
  /** Rejects with a readable message if a shortcut is invalid or taken. */
  setShortcuts: (show: string, session: string) => invoke<void>("set_shortcuts", { show, session }),
  setTrayTooltip: (text: string) => invoke<void>("set_tray_tooltip", { text }),
  dataDir: () => invoke<string>("get_data_dir"),
  openDataDir: () => invoke<void>("open_data_dir"),
  /** Returns the new backup's path, or null if today's backup exists. */
  dailyBackup: (date: string) => invoke<string | null>("daily_backup", { date }),
};
