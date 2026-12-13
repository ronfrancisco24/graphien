import { getDb } from "../db";

/** Typed settings keys and defaults. See docs/data-model.md "Settings". */
export interface Settings {
  "editor.vim": boolean;
  /** j/k move by wrapped line instead of by paragraph. */
  "editor.vimDisplayLines": boolean;
  "editor.relativeNumbers": boolean;
  /** User vim mappings (map / nmap / imap / vmap / noremap lines). */
  "editor.vimrc": string;
  /** Mode chosen for the last session, preselected next time. */
  "session.lastModeId": string;
  /** Chime when the time or word target is reached. */
  "session.chime": boolean;
  /** Missed days forgiven per 7 days before a streak resets. */
  "goals.graceDaysPerWeek": number;
  /** ISO time of the last JSON backup export, "" if never. */
  "data.lastBackupAt": string;
}

export const DEFAULT_SETTINGS: Settings = {
  "editor.vim": false,
  "editor.vimDisplayLines": true,
  "editor.relativeNumbers": false,
  "editor.vimrc": "",
  "session.lastModeId": "journal",
  "session.chime": true,
  "goals.graceDaysPerWeek": 1,
  "data.lastBackupAt": "",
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
