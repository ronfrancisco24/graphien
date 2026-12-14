import { useEffect, useState } from "react";
import {
  addFeedback,
  deleteFeedback,
  FEEDBACK_CATEGORIES,
  listFeedback,
  setFeedbackStatus,
  type FeedbackItem,
  type FeedbackSource,
} from "../../data/repos/feedback";
import type { Piece, Revision } from "../../data/types";
import { Button, Field, inputClass } from "../../components/ui";
import { useSetting } from "../settings/useSetting";
import { AiFeedbackPanel } from "./AiFeedbackPanel";

const STATUS_STYLE = {
  open: "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  addressed: "bg-green-200 text-green-900 dark:bg-green-900 dark:text-green-100",
  dismissed: "bg-stone-200 dark:bg-stone-800",
};

/** Feedback on a piece: add what you or a reader noticed, and track it to a revision. */
export function FeedbackSection({ piece, revisions }: { piece: Piece; revisions: Revision[] }) {
  const pieceId = piece.id;
  const [aiEnabled] = useSetting("ai.enabled");
  const [asking, setAsking] = useState(false);
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    source: "person" as FeedbackSource,
    author: "",
    category: "",
    text: "",
  });
  const reload = () => setVersion((v) => v + 1);
  const current = revisions.at(-1);
  const revNumber = (id: string | null) => revisions.find((r) => r.id === id)?.number;

  useEffect(() => {
    let cancelled = false;
    listFeedback(pieceId).then((f) => {
      if (!cancelled) setItems(f);
    });
    return () => {
      cancelled = true;
    };
  }, [pieceId, version]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!form.text.trim()) return;
    await addFeedback({ pieceId, revisionId: current?.id, ...form });
    setForm({ ...form, text: "", category: "" });
    setAdding(false);
    reload();
  }

  const open = items.filter((i) => i.status === "open").length;

  return (
    <section
      aria-labelledby="feedback-heading"
      className="mt-12 border-t border-stone-200 pt-6 dark:border-stone-800"
    >
      <div className="mb-3 flex items-center gap-3">
        <h2 id="feedback-heading" className="font-semibold">
          Feedback{" "}
          {items.length > 0 && <span className="font-normal text-stone-500">({open} open)</span>}
        </h2>
        <div className="ml-auto flex gap-2">
          {aiEnabled && !asking && current && (
            <Button onClick={() => setAsking(true)}>Get AI feedback</Button>
          )}
          {!adding && <Button onClick={() => setAdding(true)}>Add feedback</Button>}
        </div>
      </div>

      {asking && current && (
        <AiFeedbackPanel
          piece={piece}
          revision={current}
          onClose={() => setAsking(false)}
          onSaved={reload}
        />
      )}

      {adding && (
        <form
          onSubmit={add}
          aria-label="Add feedback"
          className="mb-6 rounded border border-stone-200 p-4 dark:border-stone-800"
        >
          <div className="flex flex-wrap gap-4">
            <Field label="From" htmlFor="fb-source">
              <select
                id="fb-source"
                className={inputClass}
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as FeedbackSource })}
              >
                <option value="person">A reader</option>
                <option value="self">Myself</option>
              </select>
            </Field>
            {form.source === "person" && (
              <Field label="Reader's name" htmlFor="fb-author">
                <input
                  id="fb-author"
                  className={inputClass}
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                />
              </Field>
            )}
            <Field label="About" htmlFor="fb-category">
              <select
                id="fb-category"
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="">General</option>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="What was said" htmlFor="fb-text">
            <textarea
              id="fb-text"
              rows={3}
              className={inputClass}
              placeholder="One point per item, so each can be addressed in a revision."
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={!form.text.trim()}>
              Add
            </Button>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {items.length === 0 && !adding ? (
        <p className="text-sm text-stone-500">
          No feedback yet. Share the piece with a reader, then add what they said here.
        </p>
      ) : (
        <ul className="space-y-3" data-testid="feedback-list">
          {items.map((i) => (
            <li key={i.id} className="text-sm">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                <span className={`rounded px-1.5 py-0.5 ${STATUS_STYLE[i.status]}`}>
                  {i.status}
                </span>
                <span>
                  {i.source === "self"
                    ? "Myself"
                    : i.source === "ai"
                      ? `AI${i.author ? ` (${i.author})` : ""}`
                      : (i.author ?? "A reader")}
                </span>
                {i.category && <span>· {i.category}</span>}
                {revNumber(i.revisionId) && <span>· on revision {revNumber(i.revisionId)}</span>}
                {i.status === "addressed" && revNumber(i.addressedInRevisionId) && (
                  <span>· addressed in revision {revNumber(i.addressedInRevisionId)}</span>
                )}
              </div>
              <p className={`whitespace-pre-wrap ${i.status === "open" ? "" : "text-stone-500"}`}>
                {i.text}
              </p>
              <div className="mt-1 flex gap-1">
                {i.status === "open" ? (
                  <>
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        await setFeedbackStatus(i.id, "addressed", current?.id);
                        reload();
                      }}
                    >
                      Mark addressed
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={async () => {
                        await setFeedbackStatus(i.id, "dismissed");
                        reload();
                      }}
                    >
                      Dismiss
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await setFeedbackStatus(i.id, "open");
                      reload();
                    }}
                  >
                    Reopen
                  </Button>
                )}
                <Button
                  variant="ghost"
                  aria-label="Delete feedback"
                  onClick={async () => {
                    if (!window.confirm("Delete this feedback item?")) return;
                    await deleteFeedback(i.id);
                    reload();
                  }}
                >
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
