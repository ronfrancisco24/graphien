/**
 * Thin wrapper over Tauri APIs so the UI also runs in a plain browser
 * (npm run dev, tests). Only this folder and src/data may touch @tauri-apps/*.
 */
export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
