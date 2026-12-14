import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Editor, type EditorCommands } from "../../editor/Editor";
import { StylePanel } from "../style/StylePanel";
import { useStyleCheck } from "../style/useStyleCheck";
import { useOpenFeedback } from "../feedback/useOpenFeedback";
import { OpenFeedbackList } from "../feedback/OpenFeedbackList";
import { addRevision, getPiece, getRevision } from "../../data/repos/pieces";
import {
  clearEditDraft,
  getEditDraft,
  saveEditDraft,
  type EditDraft,
} from "../../data/repos/drafts";
import type { Piece, Revision } from "../../data/types";
import { Button, inputClass } from "../../components/ui";
import { useSetting } from "../settings/useSetting";
import { registerFlush } from "../../platform/flush";

type Loaded = { piece: Piece; current: Revision; draft: EditDraft | null };

/** Edit a saved piece. Saving creates a new revision; earlier ones are kept. */
export function EditPiecePage() {
  const { pieceId = "" } = useParams();
  const [loaded, setLoaded] = useState<Loaded | null | undefined>();
  const [start, setStart] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const piece = await getPiece(pieceId);
      const current = piece?.currentRevisionId ? await getRevision(piece.currentRevisionId) : null;
      const draft = await getEditDraft(pieceId);
      if (cancelled) return;
      if (!piece || !current) return setLoaded(null);
      setLoaded({ piece, current, draft });
      if (!draft || draft.body === current.body) setStart(current.body);
    })();
    return () => {
      cancelled = true;
    };
  }, [pieceId]);

  if (loaded === undefined) return null;
  if (loaded === null) {
    return (
      <section className="mx-auto max-w-2xl p-8">
        This piece doesn't exist.{" "}
        <Link to="/library" className="underline">
          Back to library
        </Link>
      </section>
    );
  }

  // Unsaved edits from last time: ask before opening the editor.
  if (start === null && loaded.draft) {
    const { draft, current } = loaded;
    const stale = draft.baseRevisionId !== current.id;
    return (
      <section className="mx-auto max-w-2xl p-8" aria-label="Unsaved edits">
        <h1 className="mb-2 font-serif text-2xl font-semibold">Restore unsaved edits?</h1>
        <p className="mb-6 text-stone-600 dark:text-stone-400">
          You have edits to “{loaded.piece.title}” from {new Date(draft.updatedAt).toLocaleString()}{" "}
          that weren't saved as a revision.
          {stale && " The piece has changed since then; restoring replaces those changes."}
        </p>
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => setStart(draft.body)}>
            Restore edits
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              await clearEditDraft(pieceId);
              setStart(current.body);
            }}
          >
            Discard them
          </Button>
        </div>
      </section>
    );
  }

  return <PieceEditor piece={loaded.piece} current={loaded.current} startBody={start!} />;
}

function PieceEditor({
  piece,
  current,
  startBody,
}: {
  piece: Piece;
  current: Revision;
  startBody: string;
}) {
  const navigate = useNavigate();
  const [vim] = useSetting("editor.vim");
  const [displayLines] = useSetting("editor.vimDisplayLines");
  const [vimrc] = useSetting("editor.vimrc");
  const [rnu, setRnu] = useSetting("editor.relativeNumbers");

  const [body, setBody] = useState(startBody);
  const [note, setNote] = useState("");
  const [base, setBase] = useState(current);
  const bodyRef = useRef(body);
  useEffect(() => {
    bodyRef.current = body;
  });
  const changed = body !== base.body;

  // Autosave unsaved edits as a draft (cleared when a revision is saved).
  useEffect(() => {
    if (body === base.body) return;
    const id = setTimeout(
      () =>
        void saveEditDraft({
          pieceId: piece.id,
          baseRevisionId: base.id,
          body,
          updatedAt: new Date().toISOString(),
        }),
      1000,
    );
    return () => clearTimeout(id);
  }, [body, base, piece.id]);

  // Before the app hides or quits, keep unsaved edits as a draft.
  useEffect(
    () =>
      registerFlush(async () => {
        if (bodyRef.current === base.body) return;
        await saveEditDraft({
          pieceId: piece.id,
          baseRevisionId: base.id,
          body: bodyRef.current,
          updatedAt: new Date().toISOString(),
        });
      }),
    [base, piece.id],
  );

  const feedback = useOpenFeedback(piece.id);
  const { selected: addressed, reload: reloadFeedback } = feedback;
  const save = useCallback(async (): Promise<boolean> => {
    if (bodyRef.current === base.body) return false;
    const rev = await addRevision(piece.id, bodyRef.current, {
      note: note.trim() || undefined,
      addressesFeedbackIds: addressed,
    });
    setBase(rev);
    setNote("");
    reloadFeedback();
    return true;
  }, [base.body, piece.id, note, addressed, reloadFeedback]);

  const close = useCallback(() => navigate(`/library/${piece.id}`), [navigate, piece.id]);

  const leave = useCallback(async () => {
    if (bodyRef.current !== base.body) {
      // keep the edits as a draft so nothing is lost
      await saveEditDraft({
        pieceId: piece.id,
        baseRevisionId: base.id,
        body: bodyRef.current,
        updatedAt: new Date().toISOString(),
      });
    }
    close();
  }, [base, piece.id, close]);

  const style = useStyleCheck(body);
  const runStyle = style.run;
  const commands: EditorCommands = useMemo(
    () => ({
      check: runStyle,
      save: async () => {
        await save();
      },
      finish: () => void save().then(close),
      quit: () => void leave(),
    }),
    [save, close, leave, runStyle],
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-stone-200 px-4 py-2 dark:border-stone-800">
        <p className="min-w-0 flex-1 truncate font-serif font-semibold">
          {piece.title}
          <span className="ml-2 text-sm font-normal text-stone-500">
            editing revision {base.number}
            {changed ? " · unsaved changes" : ""}
          </span>
        </p>
        <input
          aria-label="Revision note"
          placeholder="What changed? (optional)"
          className={`${inputClass} max-w-xs`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button onClick={style.run} title="Or :check in vim">
          Check style
        </Button>
        <Button variant="primary" disabled={!changed} onClick={() => void save()}>
          Save revision
        </Button>
        <Button
          onClick={async () => {
            if (changed && !window.confirm("Discard your changes?")) return;
            await clearEditDraft(piece.id);
            close();
          }}
        >
          {changed ? "Discard" : "Close"}
        </Button>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <Editor
            initialValue={startBody}
            vimEnabled={vim}
            displayLines={displayLines}
            vimrc={vimrc}
            relativeNumbers={rnu}
            onRelativeNumbersChange={setRnu}
            commands={commands}
            onChange={setBody}
            issues={style.issues}
            handleRef={style.editor}
          />
        </div>
        {(style.checked || feedback.items.length > 0) && (
          <aside className="w-72 shrink-0 space-y-6 overflow-auto border-l border-stone-200 p-4 dark:border-stone-800">
            <OpenFeedbackList
              items={feedback.items}
              selected={feedback.selected}
              onToggle={feedback.toggle}
            />
            {style.checked && (
              <StylePanel
                report={style.checked.report}
                text={style.checked.text}
                stale={style.stale}
                onJump={style.jump}
                onRecheck={style.run}
                onClose={style.close}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
