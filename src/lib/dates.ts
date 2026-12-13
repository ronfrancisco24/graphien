/** Local calendar date as YYYY-MM-DD (not UTC: a session at 23:30 counts for that day). */
export function localDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parses YYYY-MM-DD as a local date at midnight. */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

/** Sums words written per local day. */
export function wordsByDay(
  sessions: { endedAt: string | null; wordsWritten: number }[],
): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of sessions) {
    if (!s.endedAt) continue;
    const key = localDateKey(new Date(s.endedAt));
    out.set(key, (out.get(key) ?? 0) + s.wordsWritten);
  }
  return out;
}
