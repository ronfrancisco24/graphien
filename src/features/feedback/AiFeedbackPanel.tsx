import { useEffect, useState } from "react";
import { Button } from "../../components/ui";
import { getLesson } from "../../content/lessons";
import { getMode } from "../../content/modes";
import { addFeedback } from "../../data/repos/feedback";
import { latestStyleLessonId } from "../../data/repos/sessions";
import { getSetting } from "../../data/repos/settings";
import type { Piece, Revision } from "../../data/types";
import {
  AI_MODELS,
  buildFeedbackRequest,
  critiqueToItems,
  requestFeedback,
  type AiCritique,
  type FeedbackRequest,
} from "../../lib/aiFeedback";
import { apiKey } from "../../platform/secrets";

type Step =
  | { kind: "preview"; req: FeedbackRequest }
  | { kind: "sending" }
  | { kind: "done"; critique: AiCritique }
  | { kind: "error"; message: string; req?: FeedbackRequest };

/**
 * Shows exactly what will be sent, sends it only on confirmation, and saves
 * the points to work on as feedback items with source "ai".
 */
export function AiFeedbackPanel({
  piece,
  revision,
  onClose,
  onSaved,
}: {
  piece: Piece;
  revision: Revision;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "sending" });

  // Build the preview when the panel opens.
  useEffect(() => {
    let cancelled = false;
    latestStyleLessonId(piece.id).then((lessonId) => {
      if (cancelled) return;
      setStep({
        kind: "preview",
        req: buildFeedbackRequest({
          title: piece.title,
          body: revision.body,
          modeName: getMode(piece.modeId)?.name,
          prompt: piece.promptText,
          audience: piece.audience,
          purpose: piece.purpose,
          styleFocus: getLesson(lessonId)?.title,
        }),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [piece, revision]);

  async function send(req: FeedbackRequest) {
    setStep({ kind: "sending" });
    try {
      const [key, model] = await Promise.all([apiKey.get(), getSetting("ai.model")]);
      if (!key) {
        setStep({ kind: "error", message: "Add your API key in Settings → Online services." });
        return;
      }
      const critique = await requestFeedback(req, { apiKey: key, model });
      const author = AI_MODELS.find((m) => m.id === model)?.label.split(" (")[0] ?? model;
      for (const item of critiqueToItems(critique)) {
        await addFeedback({
          pieceId: piece.id,
          revisionId: revision.id,
          source: "ai",
          author,
          ...item,
        });
      }
      setStep({ kind: "done", critique });
      onSaved();
    } catch (e) {
      setStep({ kind: "error", message: e instanceof Error ? e.message : String(e), req });
    }
  }

  return (
    <div
      role="region"
      aria-label="AI feedback"
      className="mb-6 rounded border border-stone-200 p-4 text-sm dark:border-stone-800"
    >
      {step.kind === "preview" && (
        <>
          <p className="mb-2">
            This is exactly what will be sent to Anthropic's Claude API. Nothing goes until you
            press Send.
          </p>
          <details className="mb-2">
            <summary className="cursor-pointer text-stone-500">Instructions to Claude</summary>
            <pre className="mt-2 max-h-60 overflow-auto rounded bg-stone-100 p-3 whitespace-pre-wrap dark:bg-stone-900">
              {step.req.system}
            </pre>
          </details>
          <pre
            data-testid="ai-preview"
            className="mb-3 max-h-80 overflow-auto rounded bg-stone-100 p-3 whitespace-pre-wrap dark:bg-stone-900"
          >
            {step.req.message}
          </pre>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => send(step.req)}>
              Send
            </Button>
            <Button onClick={onClose}>Cancel</Button>
          </div>
        </>
      )}
      {step.kind === "sending" && <p aria-live="polite">Working…</p>}
      {step.kind === "error" && (
        <>
          <p role="alert" className="mb-3 text-red-700 dark:text-red-400">
            {step.message}
          </p>
          <div className="flex gap-2">
            {step.req && <Button onClick={() => send(step.req!)}>Try again</Button>}
            <Button onClick={onClose}>Close</Button>
          </div>
        </>
      )}
      {step.kind === "done" && (
        <>
          {step.critique.strengths.length > 0 && (
            <>
              <h3 className="mb-1 font-medium">What works</h3>
              <ul className="mb-3 list-disc pl-5">
                {step.critique.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
          <p className="mb-3 text-stone-500">
            The points to work on are saved below as feedback, ready to address in a revision.
          </p>
          <Button onClick={onClose}>Close</Button>
        </>
      )}
    </div>
  );
}
