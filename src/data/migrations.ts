import init001 from "../../src-tauri/migrations/001_init.sql?raw";
import editDrafts002 from "../../src-tauri/migrations/002_edit_drafts.sql?raw";

/**
 * Ordered migrations. The Rust side registers the same files in src-tauri/src/lib.rs;
 * keep both lists in sync. Never edit a migration that has shipped: add a new one.
 */
export const migrations: { version: number; description: string; sql: string }[] = [
  { version: 1, description: "init", sql: init001 },
  { version: 2, description: "edit_drafts", sql: editDrafts002 },
];
