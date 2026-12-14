/** Goal progress, derived from sessions, revisions and projects at read time (docs/data-model.md). */
import { fromDateKey } from "./dates";

export type GoalType = "words" | "sessions" | "variety" | "project" | "revisions";
export type GoalPeriod = "day" | "week" | "month" | "deadline";

export interface Goal {
  id: string;
  type: GoalType;
  period: GoalPeriod;
  target: number;
  projectId: string | null;
  deadline: string | null;
  active: boolean;
}

export interface GoalInputs {
  sessions: { endedAt: string | null; wordsWritten: number; modeId: string | null }[];
  /** Revisions after the first: which piece, and when. */
  revisions: { pieceId: string; createdAt: string }[];
  projects: Map<string, { title: string; words: number; deadline: string | null }>;
}

export interface GoalProgress {
  current: number;
  target: number;
  met: boolean;
  label: string;
  /** For deadline goals: days left (negative when past). */
  daysLeft?: number;
}

/** Local start of the current day, week (Monday) or month. */
export function periodStart(period: Exclude<GoalPeriod, "deadline">, now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (period === "month") d.setDate(1);
  return d;
}

const PER: Record<Exclude<GoalPeriod, "deadline">, string> = {
  day: "today",
  week: "this week",
  month: "this month",
};

export function describeGoal(goal: Goal, projectTitle?: string): string {
  const n = goal.target.toLocaleString();
  const per = goal.period === "deadline" ? "" : ` ${PER[goal.period]}`;
  switch (goal.type) {
    case "words":
      return `Write ${n} words${per}`;
    case "sessions":
      return `Finish ${n} session${goal.target === 1 ? "" : "s"}${per}`;
    case "variety":
      return `Try ${n} different modes${per}`;
    case "revisions":
      return `Revise ${n} piece${goal.target === 1 ? "" : "s"}${per}`;
    case "project":
      return `${projectTitle ?? "Project"}: ${n} words${goal.deadline ? ` by ${fromDateKey(goal.deadline).toLocaleDateString()}` : ""}`;
  }
}

export function goalProgress(goal: Goal, inputs: GoalInputs, now: Date): GoalProgress {
  const target = goal.target;
  if (goal.type === "project") {
    const project = goal.projectId ? inputs.projects.get(goal.projectId) : undefined;
    const current = project?.words ?? 0;
    const daysLeft = goal.deadline
      ? Math.round(
          (fromDateKey(goal.deadline).getTime() - periodStart("day", now).getTime()) / 86_400_000,
        )
      : undefined;
    return {
      current,
      target,
      met: current >= target,
      label: describeGoal(goal, project?.title),
      daysLeft,
    };
  }

  const since = periodStart(goal.period === "deadline" ? "day" : goal.period, now).getTime();
  const inPeriod = (iso: string | null) => !!iso && new Date(iso).getTime() >= since;
  const sessions = inputs.sessions.filter((s) => inPeriod(s.endedAt));
  let current = 0;
  if (goal.type === "words") current = sessions.reduce((n, s) => n + s.wordsWritten, 0);
  if (goal.type === "sessions") current = sessions.length;
  if (goal.type === "variety") current = new Set(sessions.flatMap((s) => s.modeId ?? [])).size;
  if (goal.type === "revisions") {
    current = new Set(inputs.revisions.filter((r) => inPeriod(r.createdAt)).map((r) => r.pieceId))
      .size;
  }
  return { current, target, met: current >= target, label: describeGoal(goal) };
}
