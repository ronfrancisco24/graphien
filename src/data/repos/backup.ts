import { getDb, type SqlValue, type Statement } from "../db";
import { migrations } from "../migrations";

/** Tables in a backup, parents before children (insert order). Drafts are not backed up. */
export const BACKUP_TABLES = [
  "projects",
  "pieces",
  "revisions",
  "piece_tags",
  "sessions",
  "vocab",
  "vocab_usages",
  "feedback",
  "reading",
  "goals",
  "settings",
] as const;

/** Settings never written to a backup: secrets, and paths that only mean something on this machine. */
const PRIVATE_SETTINGS = ["ai.apiKey", "mirror.folder", "mirror.state"];

export const SCHEMA_VERSION = migrations.length;

export interface Backup {
  app: "graphien";
  format: 1;
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, Record<string, SqlValue>[]>;
}

export async function exportBackup(): Promise<Backup> {
  const db = await getDb();
  const data: Backup["data"] = {};
  for (const table of BACKUP_TABLES) {
    const rows = await db.select<Record<string, SqlValue>>(`SELECT * FROM ${table}`);
    data[table] =
      table === "settings" ? rows.filter((r) => !PRIVATE_SETTINGS.includes(String(r.key))) : rows;
  }
  return {
    app: "graphien",
    format: 1,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export class BackupError extends Error {}

/** Checks a parsed file is a Graphien backup this version can restore. */
export function validateBackup(value: unknown): Backup {
  const b = value as Partial<Backup>;
  if (!b || b.app !== "graphien" || b.format !== 1 || typeof b.data !== "object" || !b.data) {
    throw new BackupError("This isn't a Graphien backup file.");
  }
  if (typeof b.schemaVersion !== "number" || b.schemaVersion > SCHEMA_VERSION) {
    throw new BackupError("This backup is from a newer version of Graphien. Update the app first.");
  }
  for (const [table, rows] of Object.entries(b.data)) {
    if (!(BACKUP_TABLES as readonly string[]).includes(table) || !Array.isArray(rows)) {
      throw new BackupError(`Unexpected data in backup: ${table}`);
    }
  }
  return b as Backup;
}

/**
 * Replaces all data with the backup's, in one transaction. Column names are
 * checked against the real schema, so a crafted file can't inject SQL.
 * Unsaved drafts are kept.
 */
export async function restoreBackup(backup: Backup): Promise<{ pieces: number }> {
  const db = await getDb();
  const stmts: Statement[] = [];

  for (const table of [...BACKUP_TABLES].reverse()) stmts.push({ sql: `DELETE FROM ${table}` });
  stmts.push({ sql: `DELETE FROM pieces_fts` });

  for (const table of BACKUP_TABLES) {
    const rows = backup.data[table] ?? [];
    if (rows.length === 0) continue;
    const columns = new Set(
      (await db.select<{ name: string }>(`SELECT name FROM pragma_table_info($1)`, [table])).map(
        (c) => c.name,
      ),
    );
    for (const row of rows) {
      const keys = Object.keys(row);
      const unknown = keys.find((k) => !columns.has(k));
      if (unknown) throw new BackupError(`Unknown column ${table}.${unknown} in backup`);
      stmts.push({
        sql: `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(", ")})`,
        params: keys.map((k) => normalize(row[k])),
      });
    }
  }

  stmts.push({
    sql: `INSERT INTO pieces_fts (piece_id, title, body)
          SELECT p.id, p.title, r.body FROM pieces p JOIN revisions r ON r.id = p.current_revision_id`,
  });
  await db.batch(stmts);
  return { pieces: backup.data.pieces?.length ?? 0 };
}

function normalize(v: unknown): SqlValue {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  return JSON.stringify(v);
}
