import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import type { Db } from "../db";
import { migrations } from "../migrations";

/**
 * In-memory SQLite (official WASM build, includes FTS5). Used outside Tauri:
 * `npm run dev` in a browser, unit tests and e2e. Data is lost on reload.
 */
export async function openMemoryDb(): Promise<Db> {
  const sqlite3 = await sqlite3InitModule();
  const db = new sqlite3.oo1.DB(":memory:", "c");
  db.exec("PRAGMA foreign_keys = ON;");
  for (const m of migrations) db.exec(m.sql);

  return {
    async execute(sql, params = []) {
      db.exec({ sql, bind: params });
      return { rowsAffected: db.changes() };
    },
    async batch(statements) {
      db.exec("BEGIN");
      try {
        for (const s of statements) db.exec({ sql: s.sql, bind: s.params ?? [] });
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
    async select<T>(sql: string, params: unknown[] = []) {
      return db.exec({
        sql,
        bind: params as never,
        rowMode: "object",
        returnValue: "resultRows",
      }) as T[];
    },
  };
}
