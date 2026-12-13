/**
 * Database access shared by every repo. Two adapters implement it:
 *  - tauri: SQLite file on disk via tauri-plugin-sql (the real app)
 *  - wasm: in-memory SQLite (official WASM build) (browser dev, unit tests, e2e)
 * Both run the same SQL from src-tauri/migrations. Use $1, $2… placeholders.
 */
export type SqlValue = string | number | null;

export interface ExecResult {
  rowsAffected: number;
}

export interface Statement {
  sql: string;
  params?: SqlValue[];
}

export interface Db {
  execute(sql: string, params?: SqlValue[]): Promise<ExecResult>;
  select<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  /** Runs all statements in one transaction: all are written or none. */
  batch(statements: Statement[]): Promise<void>;
}

let current: Promise<Db> | null = null;

/** Returns the app's database, opening it on first use. */
export function getDb(): Promise<Db> {
  current ??= open();
  return current;
}

/** Tests: replace the database (e.g. with a fresh in-memory one). */
export function setDb(db: Db): void {
  current = Promise.resolve(db);
}

async function open(): Promise<Db> {
  const { isTauri } = await import("../platform");
  if (isTauri()) {
    const { openTauriDb } = await import("./adapters/tauri");
    return openTauriDb();
  }
  const { openMemoryDb } = await import("./adapters/wasm");
  return openMemoryDb();
}
