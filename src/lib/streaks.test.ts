import { describe, expect, it } from "vitest";
import { computeStreak } from "./streaks";

const today = new Date(2026, 11, 14); // Mon 14 Dec 2026, local
const d = (day: number) => `2026-12-${String(day).padStart(2, "0")}`;

describe("computeStreak", () => {
  it("is zero with no writing", () => {
    expect(computeStreak([], today)).toEqual({
      current: 0,
      best: 0,
      graceUsed: 0,
      wroteToday: false,
    });
  });

  it("counts consecutive days including today", () => {
    expect(computeStreak([d(12), d(13), d(14)], today)).toMatchObject({
      current: 3,
      wroteToday: true,
    });
  });

  it("not having written yet today does not break the streak", () => {
    expect(computeStreak([d(11), d(12), d(13)], today)).toMatchObject({
      current: 3,
      wroteToday: false,
    });
  });

  it("forgives one missed day per week", () => {
    // 10, 11, (12 missed), 13, 14
    const r = computeStreak([d(10), d(11), d(13), d(14)], today);
    expect(r).toMatchObject({ current: 4, graceUsed: 1 });
  });

  it("two misses within a week break it with one grace day", () => {
    // 8, (9 missed), 10, (11 missed), 12, 13
    const r = computeStreak([d(8), d(10), d(12), d(13)], today);
    expect(r.current).toBe(2);
    expect(r.best).toBe(2);
  });

  it("two misses a week apart are both forgiven", () => {
    // 1..14 except 3 and 10
    const days = [1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14].map(d);
    expect(computeStreak(days, today).current).toBe(12);
  });

  it("two consecutive misses break it", () => {
    const r = computeStreak([d(1), d(2), d(3), d(6), d(7)], today);
    expect(r.current).toBe(0); // 8..13 missed
    expect(r.best).toBe(3);
  });

  it("grace can be turned off", () => {
    expect(computeStreak([d(12), d(14)], today, 0).current).toBe(1);
  });

  it("ignores future dates", () => {
    expect(computeStreak([d(14), d(15)], today).current).toBe(1);
  });
});

describe("wordsByDay", async () => {
  const { wordsByDay } = await import("./dates");
  it("sums words per local day and skips unfinished sessions", () => {
    const at = (day: number, h: number) => new Date(2026, 11, day, h).toISOString();
    const map = wordsByDay([
      { endedAt: at(13, 23), wordsWritten: 100 },
      { endedAt: at(13, 8), wordsWritten: 50 },
      { endedAt: at(14, 0), wordsWritten: 10 },
      { endedAt: null, wordsWritten: 999 },
    ]);
    expect(Object.fromEntries(map)).toEqual({ "2026-12-13": 150, "2026-12-14": 10 });
  });
});
