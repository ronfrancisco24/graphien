import { invoke } from "@tauri-apps/api/core";
import Database from "@tauri-apps/plugin-sql";
import type { Db } from "../db";

/** SQLite file in the OS app-data folder. Migrations run on the Rust side at load. */
export async function openTauriDb(): Promise<Db> {
  const conn = await Database.load("sqlite:graphien.db");
  return {
    async execute(sql, params = []) {
      const r = await conn.execute(sql, params);
      return { rowsAffected: r.rowsAffected };
    },
    select: (sql, params = []) => conn.select(sql, params),
    // Rust command: the plugin pool can't hold a transaction across calls (src-tauri/src/db.rs).
    batch: (statements) =>
      invoke("db_batch", {
        statements: statements.map((s) => ({ sql: s.sql, params: s.params ?? [] })),
      }),
  };
}
