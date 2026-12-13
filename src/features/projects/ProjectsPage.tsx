import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { createProject, listProjects, type Project } from "../../data/repos/projects";
import { Button, Field, inputClass } from "../../components/ui";

export function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="h-2 w-full overflow-hidden rounded bg-stone-200 dark:bg-stone-800"
    >
      <div className="h-full bg-amber-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");

  useEffect(() => {
    let cancelled = false;
    listProjects({ includeDone: showDone }).then((p) => {
      if (!cancelled) setProjects(p);
    });
    return () => {
      cancelled = true;
    };
  }, [showDone]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const p = await createProject({
      title,
      modeId: "chapter",
      targetWords: Number(target) || undefined,
      deadline: deadline || undefined,
    });
    navigate(`/projects/${p.id}`);
  }

  return (
    <section className="mx-auto max-w-3xl p-8">
      <div className="mb-6 flex items-baseline gap-4">
        <h1 className="font-serif text-2xl font-semibold">Projects</h1>
        <Link to="/library" className="text-sm text-stone-500 hover:underline">
          Library
        </Link>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showDone}
            onChange={(e) => setShowDone(e.target.checked)}
          />
          Show finished
        </label>
      </div>
      <p className="mb-6 text-sm text-stone-500">
        A project keeps a longer work together: the chapters of a book, a series of essays.
      </p>

      {projects && projects.length > 0 && (
        <ul className="mb-10 space-y-3" data-testid="project-list">
          {projects.map((p) => (
            <li key={p.id} className="rounded border border-stone-200 p-4 dark:border-stone-800">
              <Link to={`/projects/${p.id}`} className="font-medium hover:underline">
                {p.title}
              </Link>
              <span className="ml-2 text-sm text-stone-500">
                {p.pieceCount} piece{p.pieceCount === 1 ? "" : "s"} · {p.words.toLocaleString()}{" "}
                words
                {p.targetWords ? ` of ${p.targetWords.toLocaleString()}` : ""}
                {p.status !== "active" ? ` · ${p.status}` : ""}
              </span>
              {p.targetWords && (
                <div className="mt-2">
                  <ProgressBar value={p.words} max={p.targetWords} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={create} className="max-w-md" aria-label="New project">
        <h2 className="mb-3 font-semibold">New project</h2>
        <Field label="Title" htmlFor="project-title">
          <input
            id="project-title"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <div className="flex gap-4">
          <Field label="Target words (optional)" htmlFor="project-target">
            <input
              id="project-target"
              type="number"
              min={1}
              className={inputClass}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
          <Field label="Deadline (optional)" htmlFor="project-deadline">
            <input
              id="project-deadline"
              type="date"
              className={inputClass}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" variant="primary" disabled={!title.trim()}>
          Create project
        </Button>
      </form>
    </section>
  );
}
