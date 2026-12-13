import { getDb } from "../db";

/** Typed settings keys and defaults. See docs/data-model.md "Settings". */
export interface Settings {
  "editor.vim": boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  "editor.vim": false,
};

export async function getSetting<K extends keyof Settings>(key: K): Promise<Settings[K]> {
  const db = await getDb();
  const rows = await db.select<{ value: string }>(`SELECT value FROM settings WHERE key = $1`, [
    key,
  ]);
  return rows[0] ? (JSON.parse(rows[0].value) as Settings[K]) : DEFAULT_SETTINGS[key];
}

export async function setSetting<K extends keyof Settings>(
  key: K,
  value: Settings[K],
): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO settings (key, value) VALUES ($1, $2)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, JSON.stringify(value)],
  );
}
