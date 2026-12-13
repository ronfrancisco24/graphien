import { getDb, type Statement } from "../db";

export type ProjectStatus = "active" | "paused" | "done";

export interface Project {
  id: string;
  title: string;
  description: string | null;
  modeId: string | null;
  targetWords: number | null;
  deadline: string | null;
  /** Piece ids in reading order. */
  pieceOrder: string[];
  status: ProjectStatus;
  /** Current word count across the project's pieces (not in the trash). */
  words: number;
  pieceCount: number;
}

interface ProjectRow {
  id: string;
  title: string;
  description: string | null;
  mode_id: string | null;
  target_words: number | null;
  deadline: string | null;
  piece_order: string;
  status: ProjectStatus;
  words: number | null;
  piece_count: number;
}

const toProject = (r: ProjectRow): Project => ({
  id: r.id,
  title: r.title,
  description: r.description,
  modeId: r.mode_id,
  targetWords: r.target_words,
  deadline: r.deadline,
  pieceOrder: JSON.parse(r.piece_order) as string[],
  status: r.status,
  words: r.words ?? 0,
  pieceCount: r.piece_count,
});

const PROJECT_SELECT = `
  SELECT j.*,
    (SELECT SUM(r.word_count) FROM pieces p JOIN revisions r ON r.id = p.current_revision_id
      WHERE p.project_id = j.id AND p.deleted_at IS NULL) AS words,
    (SELECT COUNT(*) FROM pieces p WHERE p.project_id = j.id AND p.deleted_at IS NULL) AS piece_count
  FROM projects j`;

export interface NewProject {
  title: string;
  description?: string;
  modeId?: string;
  targetWords?: number;
  deadline?: string;
}

export async function createProject(input: NewProject): Promise<Project> {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO projects (id, title, description, mode_id, target_words, deadline)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      id,
      input.title.trim() || "Untitled project",
      input.description?.trim() || null,
      input.modeId ?? null,
      input.targetWords ?? null,
      input.deadline ?? null,
    ],
  );
  return (await getProject(id))!;
}

export async function getProject(id: string): Promise<Project | null> {
  const db = await getDb();
  const rows = await db.select<ProjectRow>(`${PROJECT_SELECT} WHERE j.id = $1`, [id]);
  return rows[0] ? toProject(rows[0]) : null;
}

export async function listProjects(opts: { includeDone?: boolean } = {}): Promise<Project[]> {
  const db = await getDb();
  const rows = await db.select<ProjectRow>(
    `${PROJECT_SELECT} ${opts.includeDone ? "" : "WHERE j.status != 'done'"} ORDER BY j.title`,
  );
  return rows.map(toProject);
}

export async function updateProject(
  id: string,
  changes: Partial<
    Pick<Project, "title" | "description" | "targetWords" | "deadline" | "status" | "pieceOrder">
  >,
): Promise<Project> {
  const db = await getDb();
  const cols: Record<string, string | number | null | undefined> = {
    title: changes.title?.trim(),
    description: changes.description,
    target_words: changes.targetWords,
    deadline: changes.deadline,
    status: changes.status,
    piece_order: changes.pieceOrder && JSON.stringify(changes.pieceOrder),
  };
  const set = Object.entries(cols).filter(([k, v]) => v !== undefined && k in cols);
  if (set.length) {
    await db.execute(
      `UPDATE projects SET ${set.map(([k], i) => `${k} = $${i + 1}`).join(", ")} WHERE id = $${set.length + 1}`,
      [...set.map(([, v]) => v as string | number | null), id],
    );
  }
  return (await getProject(id))!;
}

/** Statements that put a piece at the end of a project (or take it out with null). */
export function assignPieceStatements(pieceId: string, projectId: string | null): Statement[] {
  return [
    {
      // remove from any project's order
      sql: `UPDATE projects SET piece_order = (
              SELECT json_group_array(value) FROM json_each(projects.piece_order) WHERE value != $1)
            WHERE EXISTS (SELECT 1 FROM json_each(projects.piece_order) WHERE value = $1)`,
      params: [pieceId],
    },
    { sql: `UPDATE pieces SET project_id = $1 WHERE id = $2`, params: [projectId, pieceId] },
    ...(projectId
      ? [
          {
            sql: `UPDATE projects SET piece_order = json_insert(piece_order, '$[#]', $1) WHERE id = $2`,
            params: [pieceId, projectId],
          },
        ]
      : []),
  ];
}

export async function assignPieceToProject(
  pieceId: string,
  projectId: string | null,
): Promise<void> {
  const db = await getDb();
  await db.batch(assignPieceStatements(pieceId, projectId));
}

/** Sorts pieces by the project's order; pieces missing from it go last by creation date. */
export function orderPieces<T extends { id: string; createdAt: string }>(
  project: Project,
  pieces: T[],
): T[] {
  const index = new Map(project.pieceOrder.map((id, i) => [id, i]));
  return [...pieces].sort(
    (a, b) =>
      (index.get(a.id) ?? Infinity) - (index.get(b.id) ?? Infinity) ||
      a.createdAt.localeCompare(b.createdAt),
  );
}
