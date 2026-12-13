/**
 * Suggests what to write today so practice covers many forms (principle 9)
 * and revision is part of the habit (principle 5). See docs/features.md §2.
 */

export interface SessionLite {
  modeId: string;
  kind: "new" | "revise";
  endedAt: string;
}

/** Weight for a mode never used: treated as unused for this many days. */
const NEVER_USED_DAYS = 30;
/** Suggest a Revise session after this many sessions without one. */
export const REVISE_EVERY = 7;

/**
 * Picks a mode with probability proportional to days since it was last used,
 * so the least recent modes come up most. Excluded modes are never picked.
 */
export function suggestMode(
  modeIds: string[],
  sessions: SessionLite[],
  opts: { excluded?: string[]; now?: Date; random?: () => number } = {},
): string {
  const { excluded = [], now = new Date(), random = Math.random } = opts;
  const candidates = modeIds.filter((id) => !excluded.includes(id));
  const pool = candidates.length > 0 ? candidates : modeIds;

  const lastUsed = new Map<string, number>();
  for (const s of sessions) {
    const t = Date.parse(s.endedAt);
    if (t > (lastUsed.get(s.modeId) ?? -Infinity)) lastUsed.set(s.modeId, t);
  }
  const weights = pool.map((id) => {
    const t = lastUsed.get(id);
    const days = t === undefined ? NEVER_USED_DAYS : (now.getTime() - t) / 86_400_000;
    return Math.max(0.1, days); // used today still has a small chance
  });

  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]!;
    if (r < 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/** How many sessions since the last Revise session (all of them if never). */
export function sessionsSinceRevise(sessions: SessionLite[]): number {
  const sorted = [...sessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  const i = sorted.findIndex((s) => s.kind === "revise");
  return i === -1 ? sorted.length : i;
}

export function shouldSuggestRevise(sessions: SessionLite[]): boolean {
  return sessionsSinceRevise(sessions) >= REVISE_EVERY;
}

/** The piece most in need of revision: fewest revisions, then least recently touched. */
export function pickPieceToRevise<T extends { revisionCount: number; updatedAt: string }>(
  pieces: T[],
): T | undefined {
  return [...pieces].sort(
    (a, b) => a.revisionCount - b.revisionCount || a.updatedAt.localeCompare(b.updatedAt),
  )[0];
}
