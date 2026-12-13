import { getDb } from "../db";
import type { Draft } from "../types";

/** Saves the in-progress session (crash recovery). There is at most one. */
export async function saveDraft(draft: Draft): Promise<void> {
  const db = await getDb();
  const { body, ...rest } = draft;
  await db.execute(
    `INSERT INTO drafts (id, session_setup_json, body, updated_at) VALUES ('current', $1, $2, $3)
     ON CONFLICT(id) DO UPDATE SET session_setup_json = excluded.session_setup_json,
       body = excluded.body, updated_at = excluded.updated_at`,
    [JSON.stringify(rest), body, draft.updatedAt],
  );
}

export async function getDraft(): Promise<Draft | null> {
  const db = await getDb();
  const rows = await db.select<{ session_setup_json: string; body: string }>(
    `SELECT session_setup_json, body FROM drafts WHERE id = 'current'`,
  );
  const row = rows[0];
  if (!row) return null;
  return { ...(JSON.parse(row.session_setup_json) as Omit<Draft, "body">), body: row.body };
}

export async function clearDraft(): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM drafts WHERE id = 'current'`);
}
