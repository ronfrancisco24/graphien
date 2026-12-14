import { useEffect, useState } from "react";
import { addGoal, deleteGoal, listGoals, loadGoalInputs } from "../../data/repos/goals";
import { listProjects, type Project } from "../../data/repos/projects";
import {
  goalProgress,
  type Goal,
  type GoalInputs,
  type GoalPeriod,
  type GoalType,
} from "../../lib/goals";
import { Button, Field, inputBase, inputClass } from "../../components/ui";
import { ProgressBar } from "../../components/ProgressBar";

const TYPES: Record<GoalType, string> = {
  words: "Words written",
  sessions: "Sessions finished",
  variety: "Different modes tried",
  revisions: "Pieces revised",
  project: "Project word target",
};

export function GoalsSection() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [inputs, setInputs] = useState<GoalInputs | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    type: "words" as GoalType,
    period: "day" as GoalPeriod,
    target: "500",
    projectId: "",
    deadline: "",
  });
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listGoals(), loadGoalInputs(), listProjects()]).then(([g, i, p]) => {
      if (cancelled) return;
      setGoals(g);
      setInputs(i);
      setProjects(p);
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const isProject = form.type === "project";
  const valid = Number(form.target) > 0 && (!isProject || form.projectId);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    await addGoal({
      type: form.type,
      period: isProject ? "deadline" : form.period,
      target: Number(form.target),
      projectId: isProject ? form.projectId : null,
      deadline: isProject && form.deadline ? form.deadline : null,
    });
    setSaving(false);
    setAdding(false);
    reload();
  }

  const now = new Date();
  return (
    <section aria-labelledby="goals-heading" className="mb-10">
      <div className="mb-3 flex items-center">
        <h2
          id="goals-heading"
          className="text-sm font-semibold tracking-wide text-stone-500 uppercase"
        >
          Your goals
        </h2>
        {!adding && (
          <Button className="ml-auto" onClick={() => setAdding(true)}>
            Add goal
          </Button>
        )}
      </div>

      {goals.length === 0 && !adding && (
        <p className="text-sm text-stone-500">
          No goals yet. A small daily or weekly goal is a good start.
        </p>
      )}
      {inputs && goals.length > 0 && (
        <ul className="mb-4 space-y-4" data-testid="goal-list">
          {goals.map((g) => {
            const p = goalProgress(g, inputs, now);
            return (
              <li key={g.id} aria-label={p.label}>
                <div className="mb-1 flex items-baseline gap-2 text-sm">
                  <span className="font-medium">{p.label}</span>
                  <span className="text-stone-500" data-testid="goal-progress">
                    {p.current.toLocaleString()} / {p.target.toLocaleString()}
                    {p.met ? " ✓" : ""}
                    {p.daysLeft !== undefined &&
                      !p.met &&
                      (p.daysLeft >= 0 ? ` · ${p.daysLeft} days left` : " · past the deadline")}
                  </span>
                  <Button
                    variant="ghost"
                    className="ml-auto"
                    aria-label={`Remove goal: ${p.label}`}
                    onClick={async () => {
                      await deleteGoal(g.id);
                      reload();
                    }}
                  >
                    ✕
                  </Button>
                </div>
                <ProgressBar value={p.current} max={p.target} />
              </li>
            );
          })}
        </ul>
      )}

      {adding && (
        <form
          onSubmit={add}
          aria-label="New goal"
          className="rounded border border-stone-200 p-4 dark:border-stone-800"
        >
          <div className="flex flex-wrap gap-4">
            <Field label="Goal" htmlFor="goal-type">
              <select
                id="goal-type"
                className={inputClass}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as GoalType })}
              >
                {Object.entries(TYPES).map(([k, v]) => (
                  <option key={k} value={k} disabled={k === "project" && projects.length === 0}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Target" htmlFor="goal-target">
              <input
                id="goal-target"
                type="number"
                min={1}
                className={`${inputBase} w-28`}
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
              />
            </Field>
            {isProject ? (
              <>
                <Field label="Project" htmlFor="goal-project">
                  <select
                    id="goal-project"
                    className={inputClass}
                    value={form.projectId}
                    onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  >
                    <option value="">Choose…</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="By (optional)" htmlFor="goal-deadline">
                  <input
                    id="goal-deadline"
                    type="date"
                    className={inputClass}
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  />
                </Field>
              </>
            ) : (
              <Field label="Every" htmlFor="goal-period">
                <select
                  id="goal-period"
                  className={inputClass}
                  value={form.period}
                  onChange={(e) => setForm({ ...form, period: e.target.value as GoalPeriod })}
                >
                  <option value="day">Day</option>
                  <option value="week">Week</option>
                  <option value="month">Month</option>
                </select>
              </Field>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={!valid || saving}>
              Save goal
            </Button>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      )}
    </section>
  );
}
