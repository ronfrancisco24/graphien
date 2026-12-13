import { addDays, fromDateKey, localDateKey } from "./dates";

export interface StreakResult {
  /** Days written in the current streak (grace days don't add to it). */
  current: number;
  best: number;
  /** Grace days used inside the current streak's last 7 days. */
  graceUsed: number;
  wroteToday: boolean;
}

/**
 * Streak over days with writing. A missed day is forgiven if fewer than
 * `graceDaysPerWeek` days were already forgiven in the 7 days ending on it;
 * otherwise the streak resets. Today never breaks a streak: it isn't over yet.
 * See docs/features.md §5.
 */
export function computeStreak(
  writtenDays: Iterable<string>,
  today: Date,
  graceDaysPerWeek = 1,
): StreakResult {
  const written = new Set(writtenDays);
  const todayKey = localDateKey(today);
  const wroteToday = written.has(todayKey);
  const keys = [...written].filter((k) => k <= todayKey).sort();
  if (keys.length === 0) return { current: 0, best: 0, graceUsed: 0, wroteToday };

  let current = 0;
  let best = 0;
  let graceDays: number[] = []; // day indexes forgiven in the current streak
  const start = fromDateKey(keys[0]!);
  const days = Math.round((fromDateKey(todayKey).getTime() - start.getTime()) / 86_400_000);

  for (let i = 0; i <= days; i++) {
    const key = localDateKey(addDays(start, i));
    if (written.has(key)) {
      current++;
      best = Math.max(best, current);
    } else if (key === todayKey) {
      // the day isn't over yet
    } else {
      const recent = graceDays.filter((g) => g > i - 7).length;
      if (current > 0 && recent < graceDaysPerWeek) {
        graceDays.push(i);
      } else {
        current = 0;
        graceDays = [];
      }
    }
  }

  const lastIndex = days;
  const graceUsed = graceDays.filter((g) => g > lastIndex - 7).length;
  return { current, best, graceUsed, wroteToday };
}
