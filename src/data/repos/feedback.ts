import { getDb, type Statement } from "../db";

export type FeedbackSource = "self" | "person" | "ai";
export type FeedbackStatus = "open" | "addressed" | "dismissed";

export interface FeedbackItem {
  id: string;
  pieceId: string;
  revisionId: string | null;
  source: FeedbackSource;
  author: string | null;
  text: string;
  category: string | null;
  status: FeedbackStatus;
  addressedInRevisionId: string | null;
  createdAt: string;
}

interface FeedbackRow {
  id: string;
  piece_id: string;
  revision_id: string | null;
  source: FeedbackSource;
  author: string | null;
  text: string;
  category: string | null;
  status: FeedbackStatus;
  addressed_in_revision_id: string | null;
  created_at: string;
}

const toItem = (r: FeedbackRow): FeedbackItem => ({
  id: r.id,
  pieceId: r.piece_id,
  revisionId: r.revision_id,
  source: r.source,
  author: r.author,
  text: r.text,
  category: r.category,
  status: r.status,
  addressedInRevisionId: r.addressed_in_revision_id,
  createdAt: r.created_at,
});

export const FEEDBACK_CATEGORIES = [
  "clarity",
  "structure",
  "pacing",
  "voice",
  "argument",
  "grammar",
  "word choice",
  "other",
];

export interface NewFeedback {
  pieceId: string;
  revisionId?: string | null;
  source: FeedbackSource;
  author?: string;
  text: string;
  category?: string;
}

export async function addFeedback(input: NewFeedback): Promise<FeedbackItem> {
  const text = input.text.trim();
  if (!text) throw new Error("Feedback text is required");
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO feedback (id, piece_id, revision_id, source, author, text, category, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      id,
      input.pieceId,
      input.revisionId ?? null,
      input.source,
      input.author?.trim() || null,
      text,
      input.category || null,
      new Date().toISOString(),
    ],
  );
  const rows = await db.select<FeedbackRow>(`SELECT * FROM feedback WHERE id = $1`, [id]);
  return toItem(rows[0]!);
}

/** A piece's feedback: open items first, then newest first. */
export async function listFeedback(
  pieceId: string,
  status?: FeedbackStatus,
): Promise<FeedbackItem[]> {
  const db = await getDb();
  const rows = await db.select<FeedbackRow>(
    `SELECT * FROM feedback WHERE piece_id = $1 ${status ? "AND status = $2" : ""}
     ORDER BY status != 'open', created_at DESC`,
    status ? [pieceId, status] : [pieceId],
  );
  return rows.map(toItem);
}

export async function setFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  addressedInRevisionId: string | null = null,
): Promise<void> {
  const db = await getDb();
  await db.execute(`UPDATE feedback SET status = $1, addressed_in_revision_id = $2 WHERE id = $3`, [
    status,
    status === "addressed" ? addressedInRevisionId : null,
    id,
  ]);
}

export async function deleteFeedback(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM feedback WHERE id = $1`, [id]);
}

/** Marks items addressed by a new revision. For db.batch with the revision insert. */
export function addressedStatements(ids: string[], revisionId: string): Statement[] {
  return ids.map((id) => ({
    sql: `UPDATE feedback SET status = 'addressed', addressed_in_revision_id = $1 WHERE id = $2`,
    params: [revisionId, id],
  }));
}

export interface FeedbackPattern {
  category: string;
  /** Pieces with feedback in this category (not dismissed). */
  pieces: { id: string; title: string; open: number }[];
  open: number;
}

/**
 * Recurring feedback: categories that came up on at least `minPieces` pieces,
 * most common first. Dismissed items and pieces in the trash don't count.
 */
export async function feedbackPatterns(minPieces = 2): Promise<FeedbackPattern[]> {
  const db = await getDb();
  const rows = await db.select<{ category: string; piece_id: string; title: string; open: number }>(
    `SELECT f.category, f.piece_id, p.title, SUM(f.status = 'open') AS open
     FROM feedback f JOIN pieces p ON p.id = f.piece_id
     WHERE f.status != 'dismissed' AND f.category IS NOT NULL AND p.deleted_at IS NULL
     GROUP BY f.category, f.piece_id
     ORDER BY p.updated_at DESC`,
  );
  const byCategory = new Map<string, FeedbackPattern>();
  for (const r of rows) {
    const pattern = byCategory.get(r.category) ?? { category: r.category, pieces: [], open: 0 };
    pattern.pieces.push({ id: r.piece_id, title: r.title, open: r.open });
    pattern.open += r.open;
    byCategory.set(r.category, pattern);
  }
  return [...byCategory.values()]
    .filter((p) => p.pieces.length >= minPieces)
    .sort((a, b) => b.pieces.length - a.pieces.length || b.open - a.open);
}
