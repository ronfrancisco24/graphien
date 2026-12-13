import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { clearDraft, getDraft, saveDraft } from "../../data/repos/drafts";
import { finishSession, type FinishResult } from "../../data/repos/sessions";
import type { Draft, Reflection, SessionSetup } from "../../data/types";
import { getMode } from "../../content/modes";
import { countWords } from "../../lib/wordCount";
import { Button } from "../../components/ui";
import { SessionSetupForm } from "../session/SessionSetupForm";
import { WritingSession } from "../session/WritingSession";
import { ReflectionForm } from "../session/ReflectionForm";
import { useSetting } from "../settings/useSetting";
import { StreakSummary } from "../goals/StreakSummary";

type Step =
  | { kind: "loading" }
  | { kind: "resume"; draft: Draft }
  | { kind: "setup" }
  | { kind: "writing"; draft: Draft }
  | { kind: "reflect"; draft: Draft }
  | { kind: "done"; result: FinishResult; words: number };

export function TodayPage() {
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const [lastModeId, setLastModeId] = useSetting("session.lastModeId");

  useEffect(() => {
    getDraft().then((draft) => setStep(draft ? { kind: "resume", draft } : { kind: "setup" }));
  }, []);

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
    setStep({ kind: "setup" });
  }

  async function save(draft: Draft, title: string, reflection: Reflection) {
    const result = await finishSession(draft, { title, reflection });
    setStep({ kind: "done", result, words: countWords(draft.body) });
  }

  const onFinish = useCallback((draft: Draft) => setStep({ kind: "reflect", draft }), []);
  const onLeave = useCallback(() => {
    getDraft().then((draft) => setStep(draft ? { kind: "resume", draft } : { kind: "setup" }));
  }, []);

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
          <SessionSetupForm initialModeId={lastModeId} onStart={(s) => void start(s)} />
        </>
      );
    case "writing":
      return <WritingSession initial={step.draft} onFinish={onFinish} onLeave={onLeave} />;
    case "reflect":
      return (
        <ReflectionForm
          draft={step.draft}
          onSave={(title, reflection) => save(step.draft, title, reflection)}
          onBack={() => setStep({ kind: "writing", draft: step.draft })}
        />
      );
    case "done":
      return (
        <section className="mx-auto max-w-2xl p-8">
          <h1 className="mb-2 font-serif text-2xl font-semibold">Saved</h1>
          <p className="mb-6 text-stone-600 dark:text-stone-400">
            {step.words} words added to your library.
          </p>
          <div className="flex gap-2">
            <Link
              to={`/library/${step.result.pieceId}`}
              className="rounded bg-stone-900 px-3 py-1.5 text-sm text-white dark:bg-stone-100 dark:text-stone-900"
            >
              Open piece
            </Link>
            <Button onClick={() => setStep({ kind: "setup" })}>Write another</Button>
          </div>
        </section>
      );
  }
}
