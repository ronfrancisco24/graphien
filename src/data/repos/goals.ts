import { getDb } from "../db";
import type { Goal, GoalInputs, GoalPeriod, GoalType } from "../../lib/goals";
import { listSessions } from "./sessions";
import { listProjects } from "./projects";

interface GoalRow {
  id: string;
  type: GoalType;
  period: GoalPeriod;
  target: number;
  project_id: string | null;
  deadline: string | null;
  active: number;
}

const toGoal = (r: GoalRow): Goal => ({
  id: r.id,
  type: r.type,
  period: r.period,
  target: r.target,
  projectId: r.project_id,
  deadline: r.deadline,
  active: r.active === 1,
});

export async function addGoal(input: Omit<Goal, "id" | "active">): Promise<Goal> {
  if (!(input.target > 0)) throw new Error("A goal needs a target above zero");
  if (input.type === "project" && !input.projectId)
    throw new Error("A project goal needs a project");
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO goals (id, type, period, target, project_id, deadline) VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, input.type, input.period, Math.round(input.target), input.projectId, input.deadline],
  );
  return { ...input, id, active: true };
}

export async function listGoals(): Promise<Goal[]> {
  const db = await getDb();
  const rows = await db.select<GoalRow>(`SELECT * FROM goals WHERE active = 1 ORDER BY rowid`);
  return rows.map(toGoal);
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await getDb();
  await db.execute(`DELETE FROM goals WHERE id = $1`, [id]);
}

/** Everything goal progress is derived from. */
export async function loadGoalInputs(): Promise<GoalInputs> {
  const db = await getDb();
  const [sessions, revisions, projects] = await Promise.all([
    listSessions(),
    db.select<{ piece_id: string; created_at: string }>(
      `SELECT r.piece_id, r.created_at FROM revisions r JOIN pieces p ON p.id = r.piece_id
       WHERE r.number > 1 AND p.deleted_at IS NULL`,
    ),
    listProjects({ includeDone: true }),
  ]);
  return {
    sessions,
    revisions: revisions.map((r) => ({ pieceId: r.piece_id, createdAt: r.created_at })),
    projects: new Map(
      projects.map((p) => [p.id, { title: p.title, words: p.words, deadline: p.deadline }]),
    ),
  };
}
