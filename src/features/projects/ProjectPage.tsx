import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  getProject,
  orderPieces,
  updateProject,
  type Project,
  type ProjectStatus,
} from "../../data/repos/projects";
import { listPieces } from "../../data/repos/pieces";
import type { Piece } from "../../data/types";
import { Button, inputClass } from "../../components/ui";
import { ProgressBar } from "../../components/ProgressBar";

export function ProjectPage() {
  const { projectId = "" } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null | undefined>();
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProject(projectId), listPieces({ projectId })]).then(([p, list]) => {
      if (cancelled) return;
      setProject(p);
      setPieces(p ? orderPieces(p, list) : []);
    });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (project === undefined) return null;
  if (project === null) return <p className="p-8">This project doesn't exist.</p>;

  async function update(changes: Parameters<typeof updateProject>[1]) {
    setProject(await updateProject(projectId, changes));
  }

  async function move(index: number, by: -1 | 1) {
    const next = [...pieces];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    setPieces(next);
    await update({ pieceOrder: next.map((p) => p.id) });
  }

  const days =
    project.deadline &&
    Math.ceil((Date.parse(project.deadline) - Date.parse(new Date().toDateString())) / 86_400_000);
  const perDay =
    project.targetWords && days && days > 0
      ? Math.ceil(Math.max(0, project.targetWords - project.words) / days)
      : null;

  return (
    <article className="mx-auto max-w-3xl p-8">
      <Link to="/projects" className="text-sm text-stone-500 hover:underline">
        ← Projects
      </Link>
      <input
        aria-label="Project title"
        key={project.title}
        defaultValue={project.title}
        onBlur={(e) => e.target.value !== project.title && void update({ title: e.target.value })}
        className="mt-4 mb-2 w-full bg-transparent font-serif text-3xl font-semibold focus-visible:outline-none"
      />
      <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-stone-600 dark:text-stone-400">
        <span data-testid="project-words">
          {project.words.toLocaleString()} words
          {project.targetWords ? ` of ${project.targetWords.toLocaleString()}` : ""}
        </span>
        {project.deadline && (
          <span>
            due {new Date(project.deadline).toLocaleDateString()}
            {perDay !== null && ` · about ${perDay.toLocaleString()} words a day to finish`}
          </span>
        )}
        <label className="ml-auto flex items-center gap-2">
          Status
          <select
            className={`${inputClass} w-auto`}
            value={project.status}
            onChange={(e) => void update({ status: e.target.value as ProjectStatus })}
          >
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="done">Done</option>
          </select>
        </label>
      </div>
      {project.targetWords && (
        <div className="mb-6">
          <ProgressBar value={project.words} max={project.targetWords} />
        </div>
      )}

      <Button
        variant="primary"
        className="mb-6"
        onClick={() => navigate("/today", { state: { projectId: project.id } })}
      >
        {pieces.length ? "Write the next piece" : "Write the first piece"}
      </Button>

      {pieces.length === 0 ? (
        <p className="text-stone-500">No pieces yet.</p>
      ) : (
        <ol
          className="divide-y divide-stone-200 dark:divide-stone-800"
          data-testid="project-pieces"
        >
          {pieces.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3 py-2">
              <span className="w-6 text-right text-stone-500">{i + 1}.</span>
              <Link to={`/library/${p.id}`} className="flex-1 hover:underline">
                {p.title}
              </Link>
              <span className="text-sm text-stone-500">{p.wordCount} words</span>
              <Button
                variant="ghost"
                aria-label={`Move ${p.title} up`}
                disabled={i === 0}
                onClick={() => void move(i, -1)}
              >
                ↑
              </Button>
              <Button
                variant="ghost"
                aria-label={`Move ${p.title} down`}
                disabled={i === pieces.length - 1}
                onClick={() => void move(i, 1)}
              >
                ↓
              </Button>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
