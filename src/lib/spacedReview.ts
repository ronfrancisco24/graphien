/** Review schedule for vocabulary words. See docs/features.md §4. */

export const INTERVALS = [1, 3, 7, 14, 30];
/** Natural uses needed before a word counts as confident. */
export const CONFIDENT_AFTER = 3;

export type VocabStatus = "new" | "practicing" | "confident";

/** After a use: natural moves to the next interval, awkward goes back to the first. */
export function nextReview(
  intervalDays: number,
  natural: boolean,
  now: Date,
): { intervalDays: number; nextReviewAt: string } {
  const next = natural
    ? (INTERVALS.find((d) => d > intervalDays) ?? INTERVALS[INTERVALS.length - 1]!)
    : INTERVALS[0]!;
  return {
    intervalDays: next,
    nextReviewAt: new Date(now.getTime() + next * 86_400_000).toISOString(),
  };
}

export function statusFor(usages: number, naturalUses: number): VocabStatus {
  if (naturalUses >= CONFIDENT_AFTER) return "confident";
  return usages > 0 ? "practicing" : "new";
}
