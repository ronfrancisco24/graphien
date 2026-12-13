import { getDb } from "../db";
import type { Piece, Revision } from "../types";
import { countWords } from "../../lib/wordCount";

interface PieceRow {
  id: string;
  title: string;
  mode_id: string;
  project_id: string | null;
  prompt_text: string | null;
  audience: string | null;
  purpose: string | null;
  favorite: number;
  current_revision_id: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface RevisionRow {
  id: string;
  piece_id: string;
  number: number;
  body: string;
  word_count: number;
  session_id: string | null;
  note: string | null;
  created_at: string;
}

const toPiece = (r: PieceRow): Piece => ({
  id: r.id,
  title: r.title,
  modeId: r.mode_id,
  projectId: r.project_id,
  promptText: r.prompt_text,
  audience: r.audience,
  purpose: r.purpose,
  favorite: r.favorite === 1,
  currentRevisionId: r.current_revision_id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
  deletedAt: r.deleted_at,
});

const toRevision = (r: RevisionRow): Revision => ({
  id: r.id,
  pieceId: r.piece_id,
  number: r.number,
  body: r.body,
  wordCount: r.word_count,
  sessionId: r.session_id,
  note: r.note,
  createdAt: r.created_at,
});

export interface NewPiece {
  title: string;
  modeId: string;
  body: string;
  promptText?: string;
  audience?: string;
  purpose?: string;
}

/**
 * Creates a piece and its first revision.
 * TODO(phase 1): make this atomic. tauri-plugin-sql uses a connection pool, so
 * BEGIN/COMMIT across separate calls is unreliable; add a Rust command that runs
 * a list of statements in one transaction.
 */
export async function createPiece(input: NewPiece): Promise<Piece> {
  const db = await getDb();
  const now = new Date().toISOString();
  const pieceId = crypto.randomUUID();
  const revisionId = crypto.randomUUID();

  await db.execute(
    `INSERT INTO pieces (id, title, mode_id, prompt_text, audience, purpose, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      pieceId,
      input.title,
      input.modeId,
      input.promptText ?? null,
      input.audience ?? null,
      input.purpose ?? null,
      now,
      now,
    ],
  );
  await db.execute(
    `INSERT INTO revisions (id, piece_id, number, body, word_count, created_at)
     VALUES ($1, $2, 1, $3, $4, $5)`,
    [revisionId, pieceId, input.body, countWords(input.body), now],
  );
  await db.execute(`UPDATE pieces SET current_revision_id = $1 WHERE id = $2`, [
    revisionId,
    pieceId,
  ]);
  await db.execute(`INSERT INTO pieces_fts (piece_id, title, body) VALUES ($1, $2, $3)`, [
    pieceId,
    input.title,
    input.body,
  ]);

  const piece = await getPiece(pieceId);
  if (!piece) throw new Error("createPiece: piece not found after insert");
  return piece;
}

export async function getPiece(id: string): Promise<Piece | null> {
  const db = await getDb();
  const rows = await db.select<PieceRow>(`SELECT * FROM pieces WHERE id = $1`, [id]);
  return rows[0] ? toPiece(rows[0]) : null;
}

export async function listPieces(): Promise<Piece[]> {
  const db = await getDb();
  const rows = await db.select<PieceRow>(
    `SELECT * FROM pieces WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
  );
  return rows.map(toPiece);
}

export async function listRevisions(pieceId: string): Promise<Revision[]> {
  const db = await getDb();
  const rows = await db.select<RevisionRow>(
    `SELECT * FROM revisions WHERE piece_id = $1 ORDER BY number`,
    [pieceId],
  );
  return rows.map(toRevision);
}

export async function searchPieces(query: string): Promise<Piece[]> {
  const db = await getDb();
  const rows = await db.select<PieceRow>(
    `SELECT p.* FROM pieces_fts f JOIN pieces p ON p.id = f.piece_id
     WHERE pieces_fts MATCH $1 AND p.deleted_at IS NULL ORDER BY rank`,
    [query],
  );
  return rows.map(toPiece);
}
