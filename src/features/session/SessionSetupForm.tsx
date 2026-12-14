import { useEffect, useState } from "react";
import { listPieces } from "../../data/repos/pieces";
import { listProjects, type Project } from "../../data/repos/projects";
import { listWords, wordsDue, type VocabWord } from "../../data/repos/vocab";

const MAX_VOCAB = 5;
import { LESSONS } from "../../content/lessons";
import { addReading, type ReadingType } from "../../data/repos/reading";

/** The reading-log type for a mode's model texts. */
const MODEL_TEXT_TYPE: Record<string, ReadingType> = {
  essay: "essay",
  persuasive: "essay",
  review: "essay",
  article: "article",
  technical: "article",
  chapter: "book",
};
import type { Piece } from "../../data/types";
import { getMode, MODES, pickPrompt, type PracticeMode } from "../../content/modes";
import type { ConstraintType, SessionSetup } from "../../data/types";
import { Button, Field, inputBase, inputClass } from "../../components/ui";

const MINUTE_PRESETS = [5, 10, 15, 25, 45, 60];
const WORD_PRESETS = [150, 300, 500, 750, 1000];

export function SessionSetupForm({
  initialModeId,
  initialProjectId = "",
  initialLessonId = "",
  suggested = false,
  onStart,
}: {
  initialModeId: string;
  /** Preselects a project (e.g. "Write the next piece" from a project). */
  initialProjectId?: string;
  /** Preselects a style focus (e.g. "Practice this" on a lesson). */
  initialLessonId?: string;
  /** initialModeId is today's suggestion for variety. */
  suggested?: boolean;
  onStart: (setup: SessionSetup) => void;
}) {
  const [mode, setMode] = useState<PracticeMode>(() => getMode(initialModeId) ?? MODES[0]!);
  const [prompt, setPrompt] = useState(() => pickPrompt(mode));
  const [customPrompt, setCustomPrompt] = useState<string | null>(null);
  const [audience, setAudience] = useState(prompt.audience ?? "");
  const [purpose, setPurpose] = useState(prompt.purpose ?? "");
  const [type, setType] = useState<ConstraintType>("time");
  const [minutes, setMinutes] = useState(mode.defaultMinutes);
  const [words, setWords] = useState(mode.defaultWords);
  const [endWhen, setEndWhen] = useState<"first" | "all">("first");
  const [strict, setStrict] = useState(false);
  const [sourcePieceId, setSourcePieceId] = useState("");
  const [projectId, setProjectId] = useState(initialProjectId);
  const [lessonId, setLessonId] = useState(initialLessonId);
  const [listedFor, setListedFor] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [bank, setBank] = useState<VocabWord[]>([]);
  const [vocabIds, setVocabIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    listWords().then((w) => {
      if (!cancelled) setBank(w);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    listProjects().then((list) => {
      if (!cancelled) setProjects(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const isRewrite = mode.id === "rewrite";

  useEffect(() => {
    if (!isRewrite) return;
    let cancelled = false;
    listPieces().then((list) => {
      if (!cancelled) setPieces(list);
    });
    return () => {
      cancelled = true;
    };
  }, [isRewrite]);

  function choosePrompt(next: typeof prompt) {
    setPrompt(next);
    setCustomPrompt(null);
    setAudience(next.audience ?? "");
    setPurpose(next.purpose ?? "");
  }

  function chooseMode(next: PracticeMode) {
    setMode(next);
    setMinutes(next.defaultMinutes);
    setWords(next.defaultWords);
    choosePrompt(pickPrompt(next));
  }

  const promptText = customPrompt ?? prompt.text;
  const usesTime = type === "time" || type === "both";
  const usesWords = type === "words" || type === "both";

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!promptText.trim() || (isRewrite && !sourcePieceId)) return;
    onStart({
      kind: "new",
      modeId: mode.id,
      promptId: customPrompt === null ? prompt.id : undefined,
      promptText: promptText.trim(),
      audience: audience.trim(),
      purpose: purpose.trim(),
      constraint: {
        type,
        ...(usesTime ? { minutes } : {}),
        ...(usesWords ? { words } : {}),
        ...(type === "both" ? { endWhen } : {}),
      },
      strict,
      ...(isRewrite ? { sourcePieceId } : {}),
      ...(projectId ? { projectId } : {}),
      ...(lessonId ? { styleLessonId: lessonId } : {}),
      ...(vocabIds.length ? { vocabWordIds: vocabIds } : {}),
    });
  }

  return (
    <form onSubmit={start} className="mx-auto max-w-2xl p-8" aria-label="Session setup">
      <h1 className="mb-6 font-serif text-2xl font-semibold">What will you write today?</h1>

      <fieldset className="mb-6">
        <legend className="mb-2 text-sm font-medium">Practice mode</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MODES.map((m) => (
            <label
              key={m.id}
              className={`cursor-pointer rounded border p-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-amber-500 ${
                m.id === mode.id
                  ? "border-amber-500 bg-amber-50 dark:bg-amber-950/40"
                  : "border-stone-200 hover:bg-stone-100 dark:border-stone-800 dark:hover:bg-stone-900"
              }`}
            >
              <input
                type="radio"
                name="mode"
                value={m.id}
                checked={m.id === mode.id}
                onChange={() => chooseMode(m)}
                className="sr-only"
              />
              <div className="flex items-center gap-2">
                <span className="font-medium">{m.name}</span>
                {suggested && m.id === initialModeId && (
                  <span className="rounded bg-amber-200 px-1.5 py-0.5 text-xs text-amber-900 dark:bg-amber-800 dark:text-amber-100">
                    suggested
                  </span>
                )}
              </div>
              <div className="text-stone-500">{m.description}</div>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Prompt" htmlFor="prompt">
        <div className="flex gap-2">
          <textarea
            id="prompt"
            rows={2}
            className={inputClass}
            value={promptText}
            onChange={(e) => setCustomPrompt(e.target.value)}
          />
          <Button onClick={() => choosePrompt(pickPrompt(mode, prompt.id))} title="Another prompt">
            Reroll
          </Button>
        </div>
        {mode.structureHint && <p className="mt-1 text-sm text-stone-500">{mode.structureHint}</p>}
      </Field>

      {mode.modelTexts.length > 0 && (
        <p className="-mt-2 mb-4 text-sm text-stone-500" data-testid="model-texts">
          Read for this form:{" "}
          {mode.modelTexts.map((t, i) => (
            <span key={t.title}>
              {i > 0 && "; "}
              <cite>{t.title}</cite> by {t.author}
            </span>
          ))}{" "}
          {listedFor === mode.id ? (
            <span role="status">· on your reading list</span>
          ) : (
            <button
              type="button"
              className="text-amber-700 hover:underline dark:text-amber-400"
              onClick={async () => {
                for (const t of mode.modelTexts) {
                  await addReading({
                    title: t.title,
                    author: t.author,
                    url: t.url,
                    type: MODEL_TEXT_TYPE[mode.id] ?? "other",
                  });
                }
                setListedFor(mode.id);
              }}
            >
              + Add to reading list
            </button>
          )}
        </p>
      )}

      {isRewrite && (
        <Field label="Piece to rewrite" htmlFor="source">
          {pieces.length === 0 ? (
            <p className="text-sm text-stone-500">
              Write a few pieces first; then you can rewrite them here.
            </p>
          ) : (
            <select
              id="source"
              className={inputClass}
              value={sourcePieceId}
              onChange={(e) => setSourcePieceId(e.target.value)}
            >
              <option value="">Choose a piece…</option>
              {pieces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Field label="Audience" htmlFor="audience">
          <input
            id="audience"
            className={inputClass}
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="Who is this for?"
          />
        </Field>
        <Field label="Purpose" htmlFor="purpose">
          <input
            id="purpose"
            className={inputClass}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="What should it do?"
          />
        </Field>
      </div>

      {projects.length > 0 && (
        <Field label="Project" htmlFor="project">
          <select
            id="project"
            className={inputClass}
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">None</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </Field>
      )}

      <Field label="Style focus (optional)" htmlFor="style-focus">
        <select
          id="style-focus"
          className={inputClass}
          value={lessonId}
          onChange={(e) => setLessonId(e.target.value)}
        >
          <option value="">None</option>
          {LESSONS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
      </Field>

      <fieldset className="mb-4" aria-label="Vocabulary practice">
        <legend className="mb-2 text-sm font-medium">Vocabulary practice (optional)</legend>
        {bank.length === 0 ? (
          <p className="text-sm text-stone-500">
            Add words on the Vocabulary page to practice them in your writing.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {vocabIds.map((id) => {
              const w = bank.find((b) => b.id === id);
              return (
                <span
                  key={id}
                  className="flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-sm dark:bg-amber-950"
                >
                  {w?.word}
                  <button
                    type="button"
                    aria-label={`Remove ${w?.word}`}
                    onClick={() => setVocabIds(vocabIds.filter((v) => v !== id))}
                    className="text-stone-500 hover:text-stone-900"
                  >
                    ×
                  </button>
                </span>
              );
            })}
            {vocabIds.length < MAX_VOCAB && (
              <select
                aria-label="Add a vocabulary word"
                className={`${inputBase} w-auto`}
                value=""
                onChange={(e) => e.target.value && setVocabIds([...vocabIds, e.target.value])}
              >
                <option value="">Add a word…</option>
                {bank
                  .filter((w) => !vocabIds.includes(w.id))
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.word}
                    </option>
                  ))}
              </select>
            )}
            <Button
              onClick={async () => setVocabIds((await wordsDue(3)).map((w) => w.id))}
              title="Words you haven't used yet or that are due for review"
            >
              Pick words due
            </Button>
          </div>
        )}
      </fieldset>

      <fieldset className="mb-4">
        <legend className="mb-2 text-sm font-medium">Limit</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          {(
            [
              ["time", "Time"],
              ["words", "Words"],
              ["both", "Both"],
              ["open", "Open"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex items-center gap-1.5">
              <input
                type="radio"
                name="constraint"
                checked={type === value}
                onChange={() => setType(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mb-6 flex flex-wrap items-end gap-6">
        {usesTime && (
          <Field label="Minutes" htmlFor="minutes">
            <input
              id="minutes"
              type="number"
              min={1}
              max={600}
              list="minute-presets"
              className={`${inputBase} w-24`}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))}
            />
            <datalist id="minute-presets">
              {MINUTE_PRESETS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </Field>
        )}
        {usesWords && (
          <Field label="Words" htmlFor="words">
            <input
              id="words"
              type="number"
              min={1}
              max={100000}
              list="word-presets"
              className={`${inputBase} w-28`}
              value={words}
              onChange={(e) => setWords(Math.max(1, Number(e.target.value) || 1))}
            />
            <datalist id="word-presets">
              {WORD_PRESETS.map((w) => (
                <option key={w} value={w} />
              ))}
            </datalist>
          </Field>
        )}
        {type === "both" && (
          <Field label="Done when" htmlFor="endWhen">
            <select
              id="endWhen"
              className={inputClass}
              value={endWhen}
              onChange={(e) => setEndWhen(e.target.value as "first" | "all")}
            >
              <option value="first">Either target is reached</option>
              <option value="all">Both targets are reached</option>
            </select>
          </Field>
        )}
      </div>

      <label className="mb-6 flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={strict}
          onChange={(e) => setStrict(e.target.checked)}
        />
        <span>
          Strict mode
          <span className="block text-stone-500">
            Free-writing: no deleting, no pausing, and no finishing before the target.
          </span>
        </span>
      </label>

      <Button
        type="submit"
        variant="primary"
        disabled={!promptText.trim() || (isRewrite && !sourcePieceId)}
      >
        Start writing
      </Button>
    </form>
  );
}
