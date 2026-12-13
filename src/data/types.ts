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
  currentRevisionId: string | null;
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
