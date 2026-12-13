import { describe, expect, it } from "vitest";
import {
  pickPieceToRevise,
  sessionsSinceRevise,
  shouldSuggestRevise,
  suggestMode,
  type SessionLite,
} from "./scheduler";

const now = new Date("2026-12-14T12:00:00Z");
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
const s = (modeId: string, days: number, kind: "new" | "revise" = "new"): SessionLite => ({
  modeId,
  kind,
  endedAt: daysAgo(days),
});

describe("suggestMode", () => {
  it("favors modes not used for longest", () => {
    const sessions = [s("journal", 0), s("essay", 20)];
    const counts: Record<string, number> = { journal: 0, essay: 0 };
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2000; i++)
      counts[suggestMode(["journal", "essay"], sessions, { now, random })]!++;
    expect(counts.essay!).toBeGreaterThan(counts.journal! * 20);
  });

  it("treats never-used modes as long unused", () => {
    expect(suggestMode(["essay", "poetry"], [s("essay", 1)], { now, random: () => 0.5 })).toBe(
      "poetry",
    );
  });

  it("never picks excluded modes unless all are excluded", () => {
    for (let i = 0; i < 50; i++) {
      expect(suggestMode(["a", "b", "c"], [], { excluded: ["a", "b"], now })).toBe("c");
    }
    expect(["a", "b"]).toContain(suggestMode(["a", "b"], [], { excluded: ["a", "b"], now }));
  });
});

describe("revise suggestions", () => {
  it("counts sessions since the last revise", () => {
    expect(sessionsSinceRevise([])).toBe(0);
    expect(sessionsSinceRevise([s("a", 1), s("a", 2), s("a", 3, "revise"), s("a", 4)])).toBe(2);
    expect(shouldSuggestRevise(Array.from({ length: 7 }, (_, i) => s("a", i)))).toBe(true);
    expect(shouldSuggestRevise(Array.from({ length: 6 }, (_, i) => s("a", i)))).toBe(false);
  });

  it("picks the least revised, then oldest piece", () => {
    const pieces = [
      { id: "new", revisionCount: 1, updatedAt: daysAgo(1) },
      { id: "old", revisionCount: 1, updatedAt: daysAgo(30) },
      { id: "revised", revisionCount: 3, updatedAt: daysAgo(60) },
    ];
    expect(pickPieceToRevise(pieces)?.id).toBe("old");
    expect(pickPieceToRevise([])).toBeUndefined();
  });
});
