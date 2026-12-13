import type { SessionConstraint } from "../data/types";

export interface Progress {
  /** Seconds left on the timer, or null without a time target. Never negative. */
  remainingSeconds: number | null;
  /** Seconds written past the time target. */
  overtimeSeconds: number;
  /** Words still needed, or null without a word target. Never negative. */
  wordsRemaining: number | null;
  timeUp: boolean;
  wordsMet: boolean;
  /** True once the session's constraint is satisfied. */
  complete: boolean;
}

/** Pure progress calculation for a session; the UI ticks `activeSeconds`. */
export function progress(c: SessionConstraint, activeSeconds: number, words: number): Progress {
  const hasTime = (c.type === "time" || c.type === "both") && !!c.minutes;
  const hasWords = (c.type === "words" || c.type === "both") && !!c.words;

  const limit = hasTime ? c.minutes! * 60 : 0;
  const timeUp = hasTime && activeSeconds >= limit;
  const wordsMet = hasWords && words >= c.words!;

  let complete: boolean;
  if (c.type === "open") complete = false;
  else if (c.type === "both") {
    complete = c.endWhen === "all" ? timeUp && wordsMet : timeUp || wordsMet;
  } else complete = timeUp || wordsMet;

  return {
    remainingSeconds: hasTime ? Math.max(0, limit - activeSeconds) : null,
    overtimeSeconds: hasTime ? Math.max(0, activeSeconds - limit) : 0,
    wordsRemaining: hasWords ? Math.max(0, c.words! - words) : null,
    timeUp,
    wordsMet,
    complete,
  };
}

/** 754 → "12:34"; 3725 → "1:02:05" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
