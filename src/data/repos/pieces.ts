import { addressedStatements } from "./feedback";
import { getDb, type Statement } from "../db";
import type { Piece, Revision } from "../types";
import { countWords } from "../../lib/wordCount";

/** Pieces in the trash longer than this are deleted for good. */
export const TRASH_DAYS = 30;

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
  tags: string | null;
  word_count: number | null;
  revision_count: number;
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
  tags: r.tags ? r.tags.split("\u001f").sort() : [],
  currentRevisionId: r.current_revision_id,
  wordCount: r.word_count ?? 0,
  revisionCount: r.revision_count,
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

/** Pieces with their tags (unit-separator joined) and current word count. */
const PIECE_SELECT = `
  SELECT p.*, r.word_count AS word_count,
    (SELECT COUNT(*) FROM revisions rc WHERE rc.piece_id = p.id) AS revision_count,
    (SELECT group_concat(tag, char(31)) FROM piece_tags t WHERE t.piece_id = p.id) AS tags
  FROM pieces p LEFT JOIN revisions r ON r.id = p.current_revision_id`;

export interface NewPiece {
  title: string;
  modeId: string;
  body: string;
  promptText?: string;
  audience?: string;
  purpose?: string;
  sessionId?: string;
  projectId?: string;
}

// ---------- statement builders (combine them in one db.batch) ----------

export function newPieceStatements(
  input: NewPiece,
  ids: { pieceId: string; revisionId: string },
  now: string,
): Statement[] {
  return [
    {
      sql: `INSERT INTO pieces (id, title, mode_id, prompt_text, audience, purpose,
              current_revision_id, created_at, updated_at, project_id)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      params: [
        ids.pieceId,
        input.title,
        input.modeId,
        input.promptText ?? null,
        input.audience ?? null,
        input.purpose ?? null,
        ids.revisionId,
        now,
        now,
        input.projectId ?? null,
      ],
    },
    {
      sql: `INSERT INTO revisions (id, piece_id, number, body, word_count, session_id, created_at)
            VALUES ($1, $2, 1, $3, $4, $5, $6)`,
      params: [
        ids.revisionId,
        ids.pieceId,
        input.body,
        countWords(input.body),
        input.sessionId ?? null,
        now,
      ],
    },
    {
      sql: `INSERT INTO pieces_fts (piece_id, title, body) VALUES ($1, $2, $3)`,
      params: [ids.pieceId, input.title, input.body],
    },
    ...(input.projectId
      ? [
          {
            sql: `UPDATE projects SET piece_order = json_insert(piece_order, '$[#]', $1) WHERE id = $2`,
            params: [ids.pieceId, input.projectId],
          },
        ]
      : []),
  ];
}

/** Appends a revision (number = last + 1) and makes it current. Old revisions are kept. */
export function newRevisionStatements(
  pieceId: string,
  revisionId: string,
  body: string,
  now: string,
  opts: { note?: string; sessionId?: string } = {},
): Statement[] {
  return [
    {
      sql: `INSERT INTO revisions (id, piece_id, number, body, word_count, session_id, note, created_at)
            SELECT $1, $2, COALESCE(MAX(number), 0) + 1, $3, $4, $5, $6, $7
            FROM revisions WHERE piece_id = $2`,
      params: [
        revisionId,
        pieceId,
        body,
        countWords(body),
        opts.sessionId ?? null,
        opts.note ?? null,
        now,
      ],
    },
    {
      sql: `UPDATE pieces SET current_revision_id = $1, updated_at = $2 WHERE id = $3`,
      params: [revisionId, now, pieceId],
    },
    ...ftsStatements(pieceId),
  ];
}

/** Rebuilds a piece's search entry from its current title and revision. */
function ftsStatements(pieceId: string): Statement[] {
  return [
    { sql: `DELETE FROM pieces_fts WHERE piece_id = $1`, params: [pieceId] },
    {
      sql: `INSERT INTO pieces_fts (piece_id, title, body)
            SELECT p.id, p.title, r.body FROM pieces p
            JOIN revisions r ON r.id = p.current_revision_id WHERE p.id = $1`,
      params: [pieceId],
    },
  ];
}

// ---------- writes ----------

/** Creates a piece and its first revision in one transaction. */
export async function createPiece(input: NewPiece): Promise<Piece> {
  const db = await getDb();
  const ids = { pieceId: crypto.randomUUID(), revisionId: crypto.randomUUID() };
  await db.batch(newPieceStatements(input, ids, new Date().toISOString()));
  return mustGet(ids.pieceId);
}

/**
 * Saves an edit as a new revision and discards the piece's edit draft,
 * in one transaction. Returns the new revision.
 */
export async function addRevision(
  pieceId: string,
  body: string,
  opts: { note?: string; sessionId?: string; addressesFeedbackIds?: string[] } = {},
): Promise<Revision> {
  const db = await getDb();
  const revisionId = crypto.randomUUID();
  await db.batch([
    ...newRevisionStatements(pieceId, revisionId, body, new Date().toISOString(), opts),
    ...addressedStatements(opts.addressesFeedbackIds ?? [], revisionId),
    { sql: `DELETE FROM drafts WHERE id = $1`, params: [`edit:${pieceId}`] },
  ]);
  const rev = await getRevision(revisionId);
  if (!rev) throw new Error("addRevision: revision not found after insert");
  return rev;
}

export async function updatePiece(
  id: string,
  changes: { title?: string; favorite?: boolean; tags?: string[] },
): Promise<Piece> {
  const db = await getDb();
  const now = new Date().toISOString();
  const stmts: Statement[] = [];
  if (changes.title !== undefined) {
    stmts.push({
      sql: `UPDATE pieces SET title = $1, updated_at = $2 WHERE id = $3`,
      params: [changes.title.trim() || "Untitled", now, id],
    });
    stmts.push(...ftsStatements(id));
  }
  if (changes.favorite !== undefined) {
    stmts.push({
      sql: `UPDATE pieces SET favorite = $1 WHERE id = $2`,
      params: [changes.favorite ? 1 : 0, id],
    });
  }
  if (changes.tags !== undefined) {
    stmts.push({ sql: `DELETE FROM piece_tags WHERE piece_id = $1`, params: [id] });
    for (const tag of normalizeTags(changes.tags)) {
      stmts.push({
        sql: `INSERT INTO piece_tags (piece_id, tag) VALUES ($1, $2)`,
        params: [id, tag],
      });
    }
  }
  if (stmts.length) await db.batch(stmts);
  return mustGet(id);
}

export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))];
}

/** Moves a piece to the trash. */
export async function trashPiece(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`UPDATE pieces SET deleted_at = $1 WHERE id = $2`, [
    new Date().toISOString(),
    id,
  ]);
}

export async function restorePiece(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`UPDATE pieces SET deleted_at = NULL WHERE id = $1`, [id]);
}

/** Permanently deletes a piece and everything attached to it. */
export async function deletePieceForever(id: string): Promise<void> {
  const db = await getDb();
  await db.batch(deleteStatements(`id = $1`, [id]));
}

/** Permanently deletes pieces that have been in the trash longer than TRASH_DAYS. */
export async function purgeTrash(now = new Date()): Promise<void> {
  const db = await getDb();
  const cutoff = new Date(now.getTime() - TRASH_DAYS * 86_400_000).toISOString();
  await db.batch(deleteStatements(`deleted_at IS NOT NULL AND deleted_at < $1`, [cutoff]));
}

function deleteStatements(where: string, params: string[]): Statement[] {
  const ids = `SELECT id FROM pieces WHERE ${where}`;
  return [
    { sql: `DELETE FROM pieces_fts WHERE piece_id IN (${ids})`, params },
    { sql: `UPDATE sessions SET piece_id = NULL WHERE piece_id IN (${ids})`, params },
    {
      sql: `UPDATE projects SET piece_order = (
              SELECT json_group_array(value) FROM json_each(projects.piece_order)
              WHERE value NOT IN (${ids}))`,
      params,
    },
    // revisions, tags and feedback cascade
    { sql: `DELETE FROM pieces WHERE ${where}`, params },
  ];
}

// ---------- reads ----------

async function mustGet(id: string): Promise<Piece> {
  const piece = await getPiece(id);
  if (!piece) throw new Error(`piece ${id} not found`);
  return piece;
}

export async function getPiece(id: string): Promise<Piece | null> {
  const db = await getDb();
  const rows = await db.select<PieceRow>(`${PIECE_SELECT} WHERE p.id = $1`, [id]);
  return rows[0] ? toPiece(rows[0]) : null;
}

export interface PieceFilter {
  modeId?: string;
  projectId?: string;
  tag?: string;
  favorite?: boolean;
  /** Full-text query. */
  query?: string;
  /** List the trash instead of the library. */
  trashed?: boolean;
}

export async function listPieces(filter: PieceFilter = {}): Promise<Piece[]> {
  const db = await getDb();
  const where: string[] = [filter.trashed ? "p.deleted_at IS NOT NULL" : "p.deleted_at IS NULL"];
  const params: string[] = [];
  const param = (v: string) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (filter.modeId) where.push(`p.mode_id = ${param(filter.modeId)}`);
  if (filter.projectId) where.push(`p.project_id = ${param(filter.projectId)}`);
  if (filter.favorite) where.push(`p.favorite = 1`);
  if (filter.tag) {
    where.push(
      `EXISTS (SELECT 1 FROM piece_tags t WHERE t.piece_id = p.id AND t.tag = ${param(filter.tag)})`,
    );
  }
  const q = filter.query?.trim();
  if (q) {
    where.push(
      `p.id IN (SELECT piece_id FROM pieces_fts WHERE pieces_fts MATCH ${param(toFtsQuery(q))})`,
    );
  }
  const rows = await db.select<PieceRow>(
    `${PIECE_SELECT} WHERE ${where.join(" AND ")} ORDER BY p.updated_at DESC`,
    params,
  );
  return rows.map(toPiece);
}

/**
 * Turns user input into a safe FTS5 query: each word becomes a quoted prefix
 * term, so punctuation can't cause syntax errors. "rain wind" → "rain"* "wind"*
 */
export function toFtsQuery(input: string): string {
  return input
    .split(/\s+/)
    .map((w) => w.replace(/"/g, ""))
    .filter(Boolean)
    .map((w) => `"${w}"*`)
    .join(" ");
}

/** Every tag in use, for filters and suggestions. */
export async function listTags(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.select<{ tag: string }>(
    `SELECT DISTINCT t.tag FROM piece_tags t JOIN pieces p ON p.id = t.piece_id
     WHERE p.deleted_at IS NULL ORDER BY t.tag`,
  );
  return rows.map((r) => r.tag);
}

export async function listRevisions(pieceId: string): Promise<Revision[]> {
  const db = await getDb();
  const rows = await db.select<RevisionRow>(
    `SELECT * FROM revisions WHERE piece_id = $1 ORDER BY number`,
    [pieceId],
  );
  return rows.map(toRevision);
}

export async function getRevision(id: string): Promise<Revision | null> {
  const db = await getDb();
  const rows = await db.select<RevisionRow>(`SELECT * FROM revisions WHERE id = $1`, [id]);
  return rows[0] ? toRevision(rows[0]) : null;
}

/** The current text of every piece not in the trash (for library-wide analysis). */
export async function currentBodies(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.select<{ body: string }>(
    `SELECT r.body FROM pieces p JOIN revisions r ON r.id = p.current_revision_id
     WHERE p.deleted_at IS NULL`,
  );
  return rows.map((r) => r.body);
}
