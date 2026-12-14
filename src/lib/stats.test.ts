import { expect, it } from "vitest";
import { computeStats } from "./stats";

it("computes totals, rates, mode distribution and averages", () => {
  const s = computeStats({
    sessions: [
      { wordsWritten: 300, activeSeconds: 600, modeId: "essay" },
      { wordsWritten: 100, activeSeconds: 300, modeId: "journal" },
      { wordsWritten: 200, activeSeconds: 900, modeId: "essay" },
      { wordsWritten: 0, activeSeconds: 0, modeId: null },
    ],
    pieces: [{ revisionCount: 1 }, { revisionCount: 4 }],
    vocab: [{ status: "new" }, { status: "confident" }, { status: "practicing" }],
  });
  expect(s).toEqual({
    totalWords: 600,
    sessions: 4,
    avgMinutes: 7.5,
    wordsPerMinute: 20,
    modes: [
      { modeId: "essay", sessions: 2 },
      { modeId: "journal", sessions: 1 },
    ],
    avgRevisions: 2.5,
    vocab: { total: 3, practicing: 1, confident: 1 },
  });
});

it("handles no data", () => {
  expect(computeStats({ sessions: [], pieces: [], vocab: [] })).toMatchObject({
    avgMinutes: 0,
    wordsPerMinute: 0,
    avgRevisions: 0,
    modes: [],
  });
});
