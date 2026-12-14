/** Writing statistics for the Goals page (docs/features.md §5). */

export interface WritingStats {
  totalWords: number;
  sessions: number;
  /** Average active minutes per session. */
  avgMinutes: number;
  /** Words written per active minute, across all sessions. */
  wordsPerMinute: number;
  /** Sessions per mode, most used first. */
  modes: { modeId: string; sessions: number }[];
  /** Average revisions per piece. */
  avgRevisions: number;
  vocab: { total: number; practicing: number; confident: number };
}

export function computeStats(input: {
  sessions: { wordsWritten: number; activeSeconds: number; modeId: string | null }[];
  pieces: { revisionCount: number }[];
  vocab: { status: "new" | "practicing" | "confident" }[];
}): WritingStats {
  const { sessions, pieces, vocab } = input;
  const totalWords = sessions.reduce((n, s) => n + s.wordsWritten, 0);
  const seconds = sessions.reduce((n, s) => n + s.activeSeconds, 0);
  const byMode = new Map<string, number>();
  for (const s of sessions) if (s.modeId) byMode.set(s.modeId, (byMode.get(s.modeId) ?? 0) + 1);
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    totalWords,
    sessions: sessions.length,
    avgMinutes: sessions.length ? round1(seconds / 60 / sessions.length) : 0,
    wordsPerMinute: seconds ? round1(totalWords / (seconds / 60)) : 0,
    modes: [...byMode]
      .map(([modeId, n]) => ({ modeId, sessions: n }))
      .sort((a, b) => b.sessions - a.sessions || a.modeId.localeCompare(b.modeId)),
    avgRevisions: pieces.length
      ? round1(pieces.reduce((n, p) => n + p.revisionCount, 0) / pieces.length)
      : 0,
    vocab: {
      total: vocab.length,
      practicing: vocab.filter((v) => v.status === "practicing").length,
      confident: vocab.filter((v) => v.status === "confident").length,
    },
  };
}
