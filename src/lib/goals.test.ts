import { describe, expect, it } from "vitest";
import { goalProgress, periodStart, type Goal, type GoalInputs } from "./goals";

// Wednesday 16 December 2026, 15:00 local
const now = new Date(2026, 11, 16, 15, 0);
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).toISOString();

const inputs: GoalInputs = {
  sessions: [
    { endedAt: at(16), wordsWritten: 300, modeId: "essay" },
    { endedAt: at(15), wordsWritten: 200, modeId: "journal" },
    { endedAt: at(14, 8), wordsWritten: 100, modeId: "essay" }, // Monday
    { endedAt: at(13), wordsWritten: 999, modeId: "poetry" }, // Sunday: last week
    { endedAt: at(1), wordsWritten: 50, modeId: "letter" },
  ],
  revisions: [
    { pieceId: "a", createdAt: at(15) },
    { pieceId: "a", createdAt: at(16) },
    { pieceId: "b", createdAt: at(10) },
  ],
  projects: new Map([["novel", { title: "Novel", words: 12000, deadline: null }]]),
};

const goal = (g: Partial<Goal>): Goal => ({
  id: "g",
  type: "words",
  period: "day",
  target: 500,
  projectId: null,
  deadline: null,
  active: true,
  ...g,
});

describe("periodStart", () => {
  it("weeks start on Monday, months on the 1st", () => {
    expect(periodStart("day", now)).toEqual(new Date(2026, 11, 16));
    expect(periodStart("week", now)).toEqual(new Date(2026, 11, 14));
    expect(periodStart("month", now)).toEqual(new Date(2026, 11, 1));
    expect(periodStart("week", new Date(2026, 11, 13, 9))).toEqual(new Date(2026, 11, 7)); // Sunday
  });
});

describe("goalProgress", () => {
  it("words per day and week", () => {
    expect(goalProgress(goal({}), inputs, now)).toMatchObject({
      current: 300,
      met: false,
      label: "Write 500 words today",
    });
    expect(goalProgress(goal({ period: "week" }), inputs, now)).toMatchObject({
      current: 600,
      met: true,
    });
  });

  it("sessions and mode variety", () => {
    expect(
      goalProgress(goal({ type: "sessions", period: "week", target: 3 }), inputs, now),
    ).toMatchObject({ current: 3, met: true, label: "Finish 3 sessions this week" });
    expect(
      goalProgress(goal({ type: "variety", period: "month", target: 4 }), inputs, now),
    ).toMatchObject({ current: 4, met: true });
  });

  it("revisions count distinct pieces revised", () => {
    expect(
      goalProgress(goal({ type: "revisions", period: "week", target: 2 }), inputs, now),
    ).toMatchObject({ current: 1, met: false, label: "Revise 2 pieces this week" });
  });

  it("project goals use the project's words and count days to the deadline", () => {
    const p = goalProgress(
      goal({
        type: "project",
        period: "deadline",
        projectId: "novel",
        target: 30000,
        deadline: "2026-12-26",
      }),
      inputs,
      now,
    );
    expect(p).toMatchObject({ current: 12000, met: false, daysLeft: 10 });
    expect(p.label).toContain("Novel: 30,000 words by");
  });
});
