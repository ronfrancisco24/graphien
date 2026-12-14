import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Editor, type EditorCommands } from "../../editor/Editor";
import { getMode } from "../../content/modes";
import { saveDraft } from "../../data/repos/drafts";
import type { Draft } from "../../data/types";
import { countWords } from "../../lib/wordCount";
import { formatDuration, progress } from "../../lib/sessionClock";
import { playChime } from "../../lib/chime";
import { Button } from "../../components/ui";
import { useSetting } from "../settings/useSetting";
import { useEditorSettings } from "../settings/useEditorSettings";
import { registerFlush } from "../../platform/flush";
import { getPiece, getRevision, listPieces } from "../../data/repos/pieces";
import { getProject, orderPieces } from "../../data/repos/projects";
import { lastParagraphs } from "../../lib/text";
import { getWords, type VocabWord } from "../../data/repos/vocab";
import { findUsages } from "../../lib/stem";
import { StylePanel } from "../style/StylePanel";
import { getLesson } from "../../content/lessons";
import { useOpenFeedback } from "../feedback/useOpenFeedback";
import { OpenFeedbackList } from "../feedback/OpenFeedbackList";
import { pinnedTakeaways, type PinnedTakeaway } from "../../data/repos/reading";
import { seededRandom } from "../../lib/random";
import { useStyleCheck } from "../style/useStyleCheck";

const AUTOSAVE_MS = 1000;
const TIME_SAVE_MS = 15_000;

export function WritingSession({
  initial,
  onFinish,
  onLeave,
}: {
  initial: Draft;
  /** Called with the final draft (already saved). */
  onFinish: (draft: Draft) => void;
  /** Leave without finishing; the draft is kept for later. */
  onLeave: () => void;
}) {
  const { setup } = initial;
  const mode = getMode(setup.modeId);
  const editorSettings = useEditorSettings();
  const [chime] = useSetting("session.chime");

  const [body, setBody] = useState(initial.body);
  const [activeSeconds, setActiveSeconds] = useState(initial.activeSeconds);
  const [paused, setPaused] = useState(false);
  const [timerHidden, setTimerHidden] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [source, setSource] = useState<{ title: string; body: string } | null>(null);
  const [vocab, setVocab] = useState<VocabWord[]>([]);
  const [showVocab, setShowVocab] = useState(true);

  useEffect(() => {
    if (!setup.vocabWordIds?.length) return;
    let cancelled = false;
    getWords(setup.vocabWordIds).then((w) => {
      if (!cancelled) setVocab(w);
    });
    return () => {
      cancelled = true;
    };
  }, [setup.vocabWordIds]);
  const [previous, setPrevious] = useState<{
    project: string;
    title: string;
    ending: string;
  } | null>(null);

  // Continuity: the end of the project's latest piece.
  useEffect(() => {
    if (!setup.projectId || setup.kind !== "new") return;
    let cancelled = false;
    (async () => {
      const project = await getProject(setup.projectId!);
      if (!project) return;
      const last = orderPieces(project, await listPieces({ projectId: project.id })).at(-1);
      const rev = last?.currentRevisionId ? await getRevision(last.currentRevisionId) : null;
      if (!cancelled && last && rev) {
        setPrevious({
          project: project.title,
          title: last.title,
          ending: lastParagraphs(rev.body),
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setup.projectId, setup.kind]);

  // Rewrite challenge: show the original alongside.
  useEffect(() => {
    if (!setup.sourcePieceId) return;
    let cancelled = false;
    (async () => {
      const piece = await getPiece(setup.sourcePieceId!);
      const rev = piece?.currentRevisionId ? await getRevision(piece.currentRevisionId) : null;
      if (!cancelled && piece && rev) setSource({ title: piece.title, body: rev.body });
    })();
    return () => {
      cancelled = true;
    };
  }, [setup.sourcePieceId]);

  const words = countWords(body);
  const style = useStyleCheck(body);
  const lesson = getLesson(setup.styleLessonId);
  const feedback = useOpenFeedback(setup.kind === "revise" ? setup.pieceId : undefined);
  const [reminder, setReminder] = useState<PinnedTakeaway | null>(null);

  // One pinned takeaway per session, stable across reloads of the same session.
  useEffect(() => {
    let cancelled = false;
    pinnedTakeaways().then((all) => {
      if (cancelled || all.length === 0) return;
      setReminder(all[Math.floor(seededRandom(initial.startedAt)() * all.length)]!);
    });
    return () => {
      cancelled = true;
    };
  }, [initial.startedAt]);
  const runStyle = style.run;
  const vocabWords = useMemo(() => vocab.map((w) => w.word), [vocab]);
  const used = useMemo(() => {
    const found = findUsages(body, vocabWords);
    return new Set(vocabWords.filter((w) => found.get(w)!.length > 0));
  }, [body, vocabWords]);
  const p = progress(setup.constraint, activeSeconds, words);
  // Strict mode: no pausing, and no finishing before the target (docs/features.md §1).
  const canFinish = !setup.strict || setup.constraint.type === "open" || p.complete;
  const strictFinish = "Strict mode: keep writing until the target.";
  const wasComplete = useRef(p.complete);

  // Latest values for saving from timers and event handlers.
  const latest = useRef({ body, activeSeconds });
  useEffect(() => {
    latest.current = { body, activeSeconds };
  });

  const persist = useCallback(async () => {
    const draft: Draft = {
      ...initial,
      body: latest.current.body,
      activeSeconds: latest.current.activeSeconds,
      updatedAt: new Date().toISOString(),
    };
    await saveDraft(draft);
    return draft;
  }, [initial]);

  // Saved before the app hides to the tray or quits
  useEffect(() => registerFlush(persist), [persist]);

  // Timer
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setActiveSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  // Debounced autosave on every change
  useEffect(() => {
    const id = setTimeout(() => void persist(), AUTOSAVE_MS);
    return () => clearTimeout(id);
  }, [body, persist]);

  // Save time spent periodically, and when the window is hidden or closed
  useEffect(() => {
    const id = setInterval(() => void persist(), TIME_SAVE_MS);
    const onHide = () => {
      if (document.visibilityState === "hidden") void persist();
    };
    const onUnload = () => void persist();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [persist]);

  // Chime once when the target is first reached
  useEffect(() => {
    if (p.complete && !wasComplete.current && chime) playChime();
    wasComplete.current = p.complete;
  }, [p.complete, chime]);

  const finish = useCallback(async () => {
    if (!latest.current.body.trim()) {
      window.alert("Write something before finishing.");
      return;
    }
    const draft = await persist();
    onFinish(draft);
  }, [persist, onFinish]);

  const leave = useCallback(async () => {
    await persist();
    onLeave();
  }, [persist, onLeave]);

  const remainingText =
    p.remainingSeconds !== null
      ? p.timeUp
        ? `+${formatDuration(p.overtimeSeconds)} overtime`
        : `${formatDuration(p.remainingSeconds)} left`
      : formatDuration(activeSeconds);

  const commands: EditorCommands = useMemo(
    () => ({
      save: async () => {
        await persist();
      },
      finish: () => (canFinish ? void finish() : strictFinish),
      quit: () => void leave(),
      vocab: () => {
        setSidebar(true);
        setShowVocab((v) => !v);
      },
      check: () => {
        setSidebar(true);
        runStyle();
      },
      pause: () => (setup.strict ? "Strict mode: no pausing." : setPaused(true)),
      resume: () => setPaused(false),
      info: () => {
        const target = p.wordsRemaining !== null ? ` · ${p.wordsRemaining} to go` : "";
        return `${words} words${target} · ${remainingText}`;
      },
    }),
    [
      persist,
      finish,
      leave,
      words,
      p.wordsRemaining,
      remainingText,
      runStyle,
      canFinish,
      setup.strict,
    ],
  );

  const status = (
    <>
      {!timerHidden && (
        <span data-testid="timer" className={p.timeUp ? "text-amber-700 dark:text-amber-400" : ""}>
          {paused ? "paused · " : ""}
          {remainingText}
        </span>
      )}
      {setup.constraint.words && (
        <span data-testid="word-target">
          target {setup.constraint.words}
          {p.wordsMet ? " ✓" : ""}
        </span>
      )}
    </>
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-stone-200 px-4 py-2 dark:border-stone-800">
        <span className="rounded bg-stone-200 px-2 py-0.5 text-xs font-medium dark:bg-stone-800">
          {mode?.name ?? setup.modeId}
        </span>
        <p className="min-w-0 flex-1 truncate font-serif" title={setup.promptText}>
          {setup.promptText}
        </p>
        {setup.strict ? (
          <span
            className="rounded bg-stone-200 px-2 py-0.5 text-xs dark:bg-stone-800"
            title="No deleting, no pausing, no finishing early"
          >
            strict
          </span>
        ) : (
          <Button variant="ghost" onClick={() => setPaused((v) => !v)}>
            {paused ? "Resume" : "Pause"}
          </Button>
        )}
        <Button variant="ghost" onClick={() => setTimerHidden((v) => !v)}>
          {timerHidden ? "Show timer" : "Hide timer"}
        </Button>
        <Button variant="ghost" onClick={() => setSidebar((v) => !v)} aria-expanded={sidebar}>
          Notes
        </Button>
        <Button variant="ghost" onClick={() => void leave()} title="Keeps your draft for later">
          Leave
        </Button>
        <Button
          variant="primary"
          disabled={!canFinish}
          title={canFinish ? undefined : strictFinish}
          onClick={() => void finish()}
        >
          Finish
        </Button>
      </header>

      {p.complete && !bannerDismissed && (
        <div
          role="status"
          className="flex items-center gap-3 bg-amber-100 px-4 py-2 text-sm dark:bg-amber-950"
        >
          <span>Target reached. Keep going, or finish when you're ready.</span>
          <Button variant="ghost" className="ml-auto" onClick={() => setBannerDismissed(true)}>
            Keep writing
          </Button>
          <Button variant="primary" onClick={() => void finish()}>
            Finish
          </Button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <Editor
            initialValue={initial.body}
            {...editorSettings}
            placeholder="Start writing…"
            commands={commands}
            onChange={setBody}
            onBlur={() => void persist()}
            highlightWords={vocabWords}
            noDeleting={setup.strict}
            issues={style.issues}
            handleRef={style.editor}
            status={status}
          />
        </div>
        {sidebar && (
          <aside
            aria-label="Session notes"
            className="w-64 shrink-0 overflow-auto border-l border-stone-200 p-4 text-sm dark:border-stone-800"
          >
            {style.checked ? (
              <div className="mb-4 border-b border-stone-200 pb-4 dark:border-stone-800">
                <StylePanel
                  report={style.checked.report}
                  text={style.checked.text}
                  stale={style.stale}
                  onJump={style.jump}
                  onRecheck={style.run}
                  onClose={style.close}
                />
              </div>
            ) : (
              <Button className="mb-4" onClick={style.run} title="Or :check in vim">
                Check style
              </Button>
            )}
            <h2 className="mb-1 font-semibold">Prompt</h2>
            <p className="mb-4 font-serif">{setup.promptText}</p>
            {setup.audience && (
              <>
                <h2 className="mb-1 font-semibold">Audience</h2>
                <p className="mb-4">{setup.audience}</p>
              </>
            )}
            {setup.purpose && (
              <>
                <h2 className="mb-1 font-semibold">Purpose</h2>
                <p className="mb-4">{setup.purpose}</p>
              </>
            )}
            {mode?.structureHint && (
              <>
                <h2 className="mb-1 font-semibold">Structure</h2>
                <p className="mb-4 text-stone-600 dark:text-stone-400">{mode.structureHint}</p>
              </>
            )}
            {reminder && (
              <blockquote
                className="mb-4 border-l-2 border-amber-500 pl-3 text-stone-700 dark:text-stone-300"
                data-testid="takeaway"
              >
                <p className="font-serif">{reminder.text}</p>
                <footer className="mt-1 text-xs text-stone-500">{reminder.source}</footer>
              </blockquote>
            )}
            {feedback.items.length > 0 && (
              <div className="mb-4">
                <OpenFeedbackList items={feedback.items} />
              </div>
            )}
            {lesson && (
              <div className="mb-4" data-testid="style-focus">
                <h2 className="mb-1 font-semibold">Style focus: {lesson.title}</h2>
                <p className="mb-2">{lesson.rule}</p>
                <p className="text-stone-500 line-through decoration-stone-400">{lesson.before}</p>
                <p className="text-stone-700 dark:text-stone-300">{lesson.after}</p>
              </div>
            )}
            {vocab.length > 0 && showVocab && (
              <div className="mb-4" data-testid="vocab-targets">
                <h2 className="mb-1 font-semibold">
                  Vocabulary ({used.size}/{vocab.length})
                </h2>
                <ul className="space-y-1">
                  {vocab.map((w) => (
                    <li key={w.id} data-used={used.has(w.word) || undefined}>
                      <span
                        className={used.has(w.word) ? "text-green-700 dark:text-green-400" : ""}
                      >
                        {used.has(w.word) ? "✓ " : "○ "}
                        <strong>{w.word}</strong>
                      </span>
                      {w.definition && (
                        <span className="text-stone-600 dark:text-stone-400">: {w.definition}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {previous && (
              <>
                <h2 className="mb-1 font-semibold">
                  Previously in {previous.project}: {previous.title}
                </h2>
                <p
                  className="mb-4 font-serif whitespace-pre-wrap text-stone-600 dark:text-stone-400"
                  data-testid="previous-ending"
                >
                  {previous.ending}
                </p>
              </>
            )}
            {setup.imitate && (
              <>
                <h2 className="mb-1 font-semibold">Write in this style</h2>
                <blockquote className="mb-4 border-l-2 border-amber-500 pl-3 font-serif whitespace-pre-wrap text-stone-700 dark:text-stone-300">
                  {setup.imitate.text}
                  {setup.imitate.source && (
                    <footer className="mt-1 font-sans text-xs text-stone-500">
                      {setup.imitate.source}
                    </footer>
                  )}
                </blockquote>
              </>
            )}
            {source && (
              <>
                <h2 className="mb-1 font-semibold">Rewriting: {source.title}</h2>
                <p
                  className="mb-4 max-h-80 overflow-auto font-serif whitespace-pre-wrap text-stone-600 dark:text-stone-400"
                  data-testid="source-text"
                >
                  {source.body}
                </p>
              </>
            )}
            {editorSettings.vimEnabled && (
              <p className="text-xs text-stone-500">
                :w save · :wq finish · :q leave · :pause · :resume · :wc · :vocab · :check · :focus
                · :typewriter
              </p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
