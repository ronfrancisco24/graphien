/** Daily reminder timing (docs/features.md §10). */
import { localDateKey } from "./dates";

/** "19:30" → minutes after midnight, or null if not a valid time. */
export function parseTime(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

/**
 * Whether to check for today's reminder: it's past the reminder time and
 * today's reminder hasn't been handled yet. (Whether you've written today is
 * checked separately, from the sessions.)
 */
export function reminderDue(now: Date, time: string, lastHandledKey: string): boolean {
  const at = parseTime(time);
  if (at === null) return false;
  if (lastHandledKey === localDateKey(now)) return false;
  return now.getHours() * 60 + now.getMinutes() >= at;
}
