/** Entity types. See docs/data-model.md. */

export interface Piece {
  id: string;
  title: string;
  modeId: string;
  projectId: string | null;
  promptText: string | null;
  audience: string | null;
  purpose: string | null;
  favorite: boolean;
  tags: string[];
  currentRevisionId: string | null;
  /** Word count of the current revision. */
  wordCount: number;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Revision {
  id: string;
  pieceId: string;
  number: number;
  body: string;
  wordCount: number;
  sessionId: string | null;
  note: string | null;
  createdAt: string;
}

export type ConstraintType = "time" | "words" | "both" | "open";

export interface SessionConstraint {
  type: ConstraintType;
  minutes?: number;
  words?: number;
  /** For "both": finish when the first target is reached, or only when all are. */
  endWhen?: "first" | "all";
}

/** Everything chosen on the setup screen. */
export interface SessionSetup {
  kind: "new" | "revise";
  modeId: string;
  /** Set for "revise" sessions. */
  pieceId?: string;
  /** Rewrite challenge: the piece being rewritten (shown alongside). */
  sourcePieceId?: string;
  /** New piece goes into this project (e.g. the next chapter of a book). */
  projectId?: string;
  /** Vocabulary words to practice in this session. */
  vocabWordIds?: string[];
  /** Style lesson to focus on (src/content/lessons). */
  styleLessonId?: string;
  /** Read-then-write: a passage to read first and imitate. */
  imitate?: { text: string; source: string };
  promptId?: string;
  promptText: string;
  audience: string;
  purpose: string;
  constraint: SessionConstraint;
  strict: boolean;
}

/** The in-progress session, saved continuously for crash recovery. */
export interface Draft {
  setup: SessionSetup;
  body: string;
  /** Word count at the start (non-zero when revising). */
  startWords: number;
  startedAt: string;
  activeSeconds: number;
  updatedAt: string;
}

export interface Reflection {
  checklist: Record<string, boolean>;
  metPurpose?: 1 | 2 | 3 | 4 | 5;
  hardest?: string;
  /** Answer to "Did you apply the style focus?" */
  appliedStyle?: boolean;
}

export interface Session {
  id: string;
  kind: "new" | "revise";
  pieceId: string | null;
  /** The piece's mode (null if the piece was deleted). */
  modeId: string | null;
  constraint: SessionConstraint;
  strict: boolean;
  startedAt: string;
  endedAt: string | null;
  activeSeconds: number;
  overtimeSeconds: number;
  wordsWritten: number;
  reflection: Reflection | null;
}
