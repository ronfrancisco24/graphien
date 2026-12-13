import { describe, expect, it } from "vitest";
import { formatDuration, progress } from "./sessionClock";

describe("progress", () => {
  it("time target", () => {
    const c = { type: "time", minutes: 10 } as const;
    expect(progress(c, 0, 0)).toMatchObject({ remainingSeconds: 600, complete: false });
    expect(progress(c, 600, 0)).toMatchObject({
      remainingSeconds: 0,
      timeUp: true,
      complete: true,
    });
    expect(progress(c, 660, 0).overtimeSeconds).toBe(60);
    expect(progress(c, 0, 0).wordsRemaining).toBeNull();
  });

  it("word target", () => {
    const c = { type: "words", words: 300 } as const;
    expect(progress(c, 9999, 299)).toMatchObject({ wordsRemaining: 1, complete: false });
    expect(progress(c, 0, 300)).toMatchObject({ wordsMet: true, complete: true });
    expect(progress(c, 0, 0).remainingSeconds).toBeNull();
  });

  it("both: first or all", () => {
    const first = { type: "both", minutes: 5, words: 100, endWhen: "first" } as const;
    const all = { ...first, endWhen: "all" } as const;
    expect(progress(first, 300, 10).complete).toBe(true);
    expect(progress(all, 300, 10).complete).toBe(false);
    expect(progress(all, 300, 100).complete).toBe(true);
  });

  it("open never completes", () => {
    expect(progress({ type: "open" }, 99999, 99999).complete).toBe(false);
  });
});

it.each([
  [0, "0:00"],
  [59, "0:59"],
  [754, "12:34"],
  [3725, "1:02:05"],
  [-5, "0:00"],
])("formatDuration(%i) = %s", (s, out) => {
  expect(formatDuration(s)).toBe(out);
});
