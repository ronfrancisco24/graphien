/**
 * The AI feedback API key. On desktop it lives in the OS keychain (see
 * src-tauri/src/secrets.rs), never in the database. In a browser (dev,
 * tests) it is kept in memory only.
 */
import { invoke } from "@tauri-apps/api/core";
import { isTauri } from ".";

let memoryKey: string | null = null;

export const apiKey = {
  async get(): Promise<string | null> {
    return isTauri() ? invoke<string | null>("api_key_get") : memoryKey;
  },
  async set(key: string): Promise<void> {
    if (isTauri()) await invoke("api_key_set", { key });
    else memoryKey = key.trim() || null;
  },
  async remove(): Promise<void> {
    if (isTauri()) await invoke("api_key_delete");
    else memoryKey = null;
  },
};
