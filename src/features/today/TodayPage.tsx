import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { clearDraft, getDraft, saveDraft } from "../../data/repos/drafts";
import { finishSession, type FinishResult } from "../../data/repos/sessions";
import type { Draft, Reflection, SessionSetup } from "../../data/types";
import { getMode, MODES } from "../../content/modes";
import { getPiece, getRevision, listPieces } from "../../data/repos/pieces";
import { listSessions } from "../../data/repos/sessions";
import { getProject } from "../../data/repos/projects";
import { getSetting } from "../../data/repos/settings";
import type { Piece } from "../../data/types";
import { pickPieceToRevise, shouldSuggestRevise, suggestMode } from "../../lib/scheduler";
import { seededRandom } from "../../lib/random";
import { localDateKey } from "../../lib/dates";
import { countWords } from "../../lib/wordCount";
import { Button } from "../../components/ui";
import { SessionSetupForm } from "../session/SessionSetupForm";
import { WarmUp } from "../vocabulary/WarmUp";
import { ReadFirst } from "../session/ReadFirst";
import { WritingSession } from "../session/WritingSession";
import { ReflectionForm } from "../session/ReflectionForm";
import { useSetting } from "../settings/useSetting";
import type { SaveExtras } from "../session/ReflectionForm";
import { StreakSummary } from "../goals/StreakSummary";

type Step =
  | { kind: "loading" }
  | { kind: "resume"; draft: Draft }
  | {
      kind: "setup";
      suggestedModeId: string;
      revise?: Piece;
      projectId?: string;
      lessonId?: string;
    }
  | { kind: "warmup"; setup: SessionSetup }
  | { kind: "read"; setup: SessionSetup }
  | { kind: "writing"; draft: Draft }
  | { kind: "reflect"; draft: Draft }
  | { kind: "done"; result: FinishResult; words: number; revised: boolean };

/** Today's suggested mode and, if one is due, a piece to revise. */
async function loadSuggestions(): Promise<{ suggestedModeId: string; revise?: Piece }> {
  const [sessions, pieces, excluded] = await Promise.all([
    listSessions(),
    listPieces(),
    getSetting("modes.excluded"),
  ]);
  const history = sessions.flatMap((s) =>
    s.modeId && s.endedAt ? [{ modeId: s.modeId, kind: s.kind, endedAt: s.endedAt }] : [],
  );
  const modeIds = MODES.map((m) => m.id).filter((id) => id !== "rewrite" || pieces.length > 0);
  const suggestedModeId = suggestMode(modeIds, history, {
    excluded,
    random: seededRandom(localDateKey(new Date())),
  });
  const revise = shouldSuggestRevise(history) ? pickPieceToRevise(pieces) : undefined;
  return { suggestedModeId, revise };
}

/** A timed session improving an existing piece. */
async function reviseDraft(pieceId: string): Promise<Draft | null> {
  const piece = await getPiece(pieceId);
  const rev = piece?.currentRevisionId ? await getRevision(piece.currentRevisionId) : null;
  if (!piece || !rev) return null;
  const now = new Date().toISOString();
  return {
    setup: {
      kind: "revise",
      modeId: piece.modeId,
      pieceId: piece.id,
      promptText: `Revise “${piece.title}”`,
      audience: piece.audience ?? "",
      purpose: piece.purpose ?? "",
      constraint: { type: "time", minutes: 20 },
      strict: false,
    },
    body: rev.body,
    startWords: countWords(rev.body),
    startedAt: now,
    activeSeconds: 0,
    updatedAt: now,
  };
}

export function TodayPage() {
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const [, setLastModeId] = useSetting("session.lastModeId");
  const location = useLocation();
  const navigate = useNavigate();
  // Read once: clearing the navigation state below must not restart the screen.
  const [{ revisePieceId, projectId, lessonId }] = useState(
    () =>
      (location.state as {
        revisePieceId?: string;
        projectId?: string;
        lessonId?: string;
      } | null) ?? {},
  );

  const showSetup = useCallback(async () => {
    setStep({ kind: "setup", ...(await loadSuggestions()) });
  }, []);

  useEffect(() => {
    (async () => {
      const draft = await getDraft();
      if (draft) return setStep({ kind: "resume", draft });
      if (revisePieceId) {
        navigate(".", { replace: true, state: null });
        const d = await reviseDraft(revisePieceId);
        if (d) {
          await saveDraft(d);
          return setStep({ kind: "writing", draft: d });
        }
      }
      if (projectId) {
        navigate(".", { replace: true, state: null });
        const project = await getProject(projectId);
        return setStep({
          kind: "setup",
          ...(await loadSuggestions()),
          suggestedModeId: project?.modeId ?? "chapter",
          projectId,
        });
      }
      if (lessonId) {
        navigate(".", { replace: true, state: null });
        return setStep({ kind: "setup", ...(await loadSuggestions()), lessonId });
      }
      await showSetup();
    })();
  }, [revisePieceId, projectId, lessonId, navigate, showSetup]);

  async function startRevise(pieceId: string) {
    const d = await reviseDraft(pieceId);
    if (!d) return;
    await saveDraft(d);
    setStep({ kind: "writing", draft: d });
  }

  // Before writing: the vocabulary warm-up, then the passage to imitate, if chosen.
  function startOrWarmUp(setup: SessionSetup, warmUp: boolean) {
    if (warmUp && setup.vocabWordIds?.length) setStep({ kind: "warmup", setup });
    else afterWarmUp(setup);
  }

  function afterWarmUp(setup: SessionSetup) {
    if (setup.imitate) setStep({ kind: "read", setup });
    else void start(setup);
  }

  async function start(setup: SessionSetup) {
    const now = new Date().toISOString();
    const draft: Draft = {
      setup,
      body: "",
      startWords: 0,
      startedAt: now,
      activeSeconds: 0,
      updatedAt: now,
    };
    await saveDraft(draft);
    setLastModeId(setup.modeId);
    setStep({ kind: "writing", draft });
  }

  async function discard() {
    if (!window.confirm("Discard this unfinished session? Its text will be lost.")) return;
    await clearDraft();
    await showSetup();
  }

  async function save(draft: Draft, title: string, reflection: Reflection, extras: SaveExtras) {
    const result = await finishSession(draft, { title, reflection, ...extras });
    setStep({
      kind: "done",
      result,
      words: Math.max(0, countWords(draft.body) - draft.startWords),
      revised: draft.setup.kind === "revise",
    });
  }

  const onFinish = useCallback((draft: Draft) => setStep({ kind: "reflect", draft }), []);
  const onLeave = useCallback(() => {
    getDraft().then((draft) => (draft ? setStep({ kind: "resume", draft }) : void showSetup()));
  }, [showSetup]);

  switch (step.kind) {
    case "loading":
      return null;
    case "resume": {
      const { draft } = step;
      return (
        <section className="mx-auto max-w-2xl p-8" aria-label="Unfinished session">
          <h1 className="mb-2 font-serif text-2xl font-semibold">Resume session?</h1>
          <p className="mb-1 text-stone-600 dark:text-stone-400">
            {getMode(draft.setup.modeId)?.name ?? draft.setup.modeId}: “{draft.setup.promptText}”
          </p>
          <p className="mb-6 text-sm text-stone-500">
            {countWords(draft.body)} words so far · last saved{" "}
            {new Date(draft.updatedAt).toLocaleString()}
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => setStep({ kind: "writing", draft })}>
              Resume
            </Button>
            <Button variant="danger" onClick={() => void discard()}>
              Discard
            </Button>
          </div>
        </section>
      );
    }
    case "setup":
      return (
        <>
          <StreakSummary />
          {step.revise && (
            <div
              className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm dark:border-amber-800 dark:bg-amber-950/40"
              data-testid="revise-suggestion"
            >
              <span>
                Time to revise. Give “{step.revise.title}” another pass: revision is where writing
                gets good.
              </span>
              <Button
                className="ml-auto shrink-0"
                onClick={() => void startRevise(step.revise!.id)}
              >
                Revise it
              </Button>
            </div>
          )}
          <SessionSetupForm
            key={step.suggestedModeId}
            initialModeId={step.suggestedModeId}
            initialProjectId={step.projectId}
            initialLessonId={step.lessonId}
            suggested={!step.projectId}
            onStart={startOrWarmUp}
          />
        </>
      );
    case "warmup":
      return (
        <WarmUp wordIds={step.setup.vocabWordIds ?? []} onDone={() => afterWarmUp(step.setup)} />
      );
    case "read":
      return <ReadFirst passage={step.setup.imitate!} onDone={() => void start(step.setup)} />;
    case "writing":
      return <WritingSession initial={step.draft} onFinish={onFinish} onLeave={onLeave} />;
    case "reflect":
      return (
        <ReflectionForm
          draft={step.draft}
          onSave={(title, reflection, extras) => save(step.draft, title, reflection, extras)}
          onBack={() => setStep({ kind: "writing", draft: step.draft })}
        />
      );
    case "done":
      return (
        <section className="mx-auto max-w-2xl p-8">
          <h1 className="mb-2 font-serif text-2xl font-semibold">
            {step.revised ? "Revision saved" : "Saved"}
          </h1>
          <p className="mb-6 text-stone-600 dark:text-stone-400">
            {step.revised
              ? `${step.words} words added in this revision.`
              : `${step.words} words added to your library.`}
          </p>
          <div className="flex gap-2">
            <Link
              to={`/library/${step.result.pieceId}`}
              className="rounded bg-stone-900 px-3 py-1.5 text-sm text-white dark:bg-stone-100 dark:text-stone-900"
            >
              Open piece
            </Link>
            <Button onClick={() => void showSetup()}>Write another</Button>
          </div>
        </section>
      );
  }
}
