import { getDb, type Statement } from "../db";
import type { Draft, Reflection, Session, SessionConstraint } from "../types";
import { newPieceStatements, newRevisionStatements } from "./pieces";
import { addressedStatements } from "./feedback";
import { usageStatements, type UsageResult } from "./vocab";
import { countWords } from "../../lib/wordCount";
import { progress } from "../../lib/sessionClock";

interface SessionRow {
  id: string;
  kind: "new" | "revise";
  piece_id: string | null;
  constraint_json: string;
  strict: number;
  started_at: string;
  ended_at: string | null;
  active_seconds: number;
  overtime_seconds: number;
  words_written: number;
  reflection_json: string | null;
  mode_id: string | null;
}

const toSession = (r: SessionRow): Session => ({
  id: r.id,
  kind: r.kind,
  pieceId: r.piece_id,
  modeId: r.mode_id,
  constraint: JSON.parse(r.constraint_json) as SessionConstraint,
  strict: r.strict === 1,
  startedAt: r.started_at,
  endedAt: r.ended_at,
  activeSeconds: r.active_seconds,
  overtimeSeconds: r.overtime_seconds,
  wordsWritten: r.words_written,
  reflection: r.reflection_json ? (JSON.parse(r.reflection_json) as Reflection) : null,
});

export interface FinishResult {
  sessionId: string;
  pieceId: string;
  revisionId: string;
}

/**
 * Ends a session: saves the piece (new) or a new revision (revise), the
 * session record and its reflection, and clears the draft — all in one transaction.
 */
export async function finishSession(
  draft: Draft,
  opts: {
    title: string;
    reflection: Reflection;
    vocab?: UsageResult[];
    /** Revise sessions: feedback items this revision addresses. */
    addressesFeedbackIds?: string[];
    now?: Date;
  },
): Promise<FinishResult> {
  const db = await getDb();
  const now = (opts.now ?? new Date()).toISOString();
  const { setup } = draft;
  const sessionId = crypto.randomUUID();
  const revisionId = crypto.randomUUID();
  const words = countWords(draft.body);
  const { overtimeSeconds } = progress(setup.constraint, draft.activeSeconds, words);

  let pieceId: string;
  const stmts: Statement[] = [];
  if (setup.kind === "revise") {
    if (!setup.pieceId) throw new Error("revise session without pieceId");
    pieceId = setup.pieceId;
  } else {
    pieceId = crypto.randomUUID();
  }

  // The session row goes first so revisions can reference it.
  stmts.push({
    sql: `INSERT INTO sessions (id, kind, piece_id, constraint_json, strict, started_at, ended_at,
            active_seconds, overtime_seconds, words_written, reflection_json, vocab_target_ids, style_lesson_id)
          VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    params: [
      sessionId,
      setup.kind,
      JSON.stringify(setup.constraint),
      setup.strict ? 1 : 0,
      draft.startedAt,
      now,
      draft.activeSeconds,
      overtimeSeconds,
      Math.max(0, words - draft.startWords),
      JSON.stringify(opts.reflection),
      JSON.stringify(setup.vocabWordIds ?? []),
      setup.styleLessonId ?? null,
    ],
  });

  if (setup.kind === "revise") {
    stmts.push(
      ...newRevisionStatements(pieceId, revisionId, draft.body, now, { sessionId }),
      ...addressedStatements(opts.addressesFeedbackIds ?? [], revisionId),
    );
  } else {
    stmts.push(
      ...newPieceStatements(
        {
          title: opts.title.trim() || "Untitled",
          modeId: setup.modeId,
          body: draft.body,
          promptText: setup.promptText,
          audience: setup.audience,
          purpose: setup.purpose,
          sessionId,
          projectId: setup.projectId,
        },
        { pieceId, revisionId },
        now,
      ),
    );
  }

  stmts.push(
    ...usageStatements(opts.vocab ?? [], { pieceId, revisionId }, opts.now ?? new Date()),
    { sql: `UPDATE sessions SET piece_id = $1 WHERE id = $2`, params: [pieceId, sessionId] },
    { sql: `DELETE FROM drafts WHERE id = 'current'`, params: [] },
  );

  await db.batch(stmts);
  return { sessionId, pieceId, revisionId };
}

/** Finished sessions with their piece's mode, newest first. */
export async function listSessions(opts: { since?: string } = {}): Promise<Session[]> {
  const db = await getDb();
  const rows = await db.select<SessionRow>(
    `SELECT s.*, p.mode_id FROM sessions s LEFT JOIN pieces p ON p.id = s.piece_id
     WHERE s.ended_at IS NOT NULL ${opts.since ? "AND s.ended_at >= $1" : ""}
     ORDER BY s.ended_at DESC`,
    opts.since ? [opts.since] : [],
  );
  return rows.map(toSession);
}

/** The style lesson of the latest session that wrote this piece, if any. */
export async function latestStyleLessonId(pieceId: string): Promise<string | undefined> {
  const db = await getDb();
  const rows = await db.select<{ style_lesson_id: string }>(
    `SELECT style_lesson_id FROM sessions
     WHERE piece_id = $1 AND style_lesson_id IS NOT NULL
     ORDER BY started_at DESC LIMIT 1`,
    [pieceId],
  );
  return rows[0]?.style_lesson_id;
}
