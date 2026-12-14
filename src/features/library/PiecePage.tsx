import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  deletePieceForever,
  getPiece,
  listRevisions,
  restorePiece,
  trashPiece,
  updatePiece,
} from "../../data/repos/pieces";
import type { Piece, Revision } from "../../data/types";
import { getMode } from "../../content/modes";
import { Button, inputBase, inputClass } from "../../components/ui";
import { pieceFileName, pieceToMarkdown } from "../../lib/markdown";
import { RevisionCompare } from "./RevisionCompare";
import { FeedbackSection } from "../feedback/FeedbackSection";
import { SharePanel } from "../feedback/SharePanel";
import { assignPieceToProject, listProjects, type Project } from "../../data/repos/projects";
import { saveTextFile } from "../../platform/files";

export function PiecePage() {
  const { pieceId = "" } = useParams();
  const navigate = useNavigate();
  const [piece, setPiece] = useState<Piece | null | undefined>();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [viewing, setViewing] = useState<string | null>(null);
  const [tagText, setTagText] = useState("");
  const [comparing, setComparing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    let cancelled = false;
    listProjects({ includeDone: true }).then((p) => {
      if (!cancelled) setProjects(p);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getPiece(pieceId), listRevisions(pieceId)]).then(([p, revs]) => {
      if (cancelled) return;
      setPiece(p);
      setRevisions(revs);
      setTagText(p?.tags.join(", ") ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [pieceId, version]);

  if (piece === undefined) return null;
  if (piece === null) {
    return (
      <section className="mx-auto max-w-2xl p-8">
        <p>
          This piece doesn't exist.{" "}
          <Link to="/library" className="underline">
            Back to library
          </Link>
        </p>
      </section>
    );
  }

  const current = revisions.find((r) => r.id === piece.currentRevisionId);
  const shown = revisions.find((r) => r.id === viewing) ?? current;
  const isOld = shown && current && shown.id !== current.id;
  const mode = getMode(piece.modeId);

  async function update(changes: Parameters<typeof updatePiece>[1]) {
    setPiece(await updatePiece(pieceId, changes));
  }

  return (
    <article className="mx-auto max-w-2xl p-8">
      <Link to="/library" className="text-sm text-stone-500 hover:underline">
        ← Library
      </Link>

      <div className="mt-4 mb-2 flex items-start gap-2">
        <input
          aria-label="Title"
          defaultValue={piece.title}
          key={piece.title}
          onBlur={(e) => {
            if (e.target.value !== piece.title) void update({ title: e.target.value });
          }}
          className="min-w-0 flex-1 bg-transparent font-serif text-3xl font-semibold focus-visible:outline-none"
        />
        <button
          type="button"
          aria-pressed={piece.favorite}
          aria-label={piece.favorite ? "Remove from favorites" : "Add to favorites"}
          onClick={() => void update({ favorite: !piece.favorite })}
          className={`mt-2 text-2xl ${piece.favorite ? "text-amber-500" : "text-stone-300 hover:text-amber-400"}`}
        >
          ★
        </button>
      </div>

      <dl className="mb-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm text-stone-600 dark:text-stone-400">
        <dt>Mode</dt>
        <dd>{mode?.name ?? piece.modeId}</dd>
        {piece.promptText && (
          <>
            <dt>Prompt</dt>
            <dd>{piece.promptText}</dd>
          </>
        )}
        {piece.audience && (
          <>
            <dt>Audience</dt>
            <dd>{piece.audience}</dd>
          </>
        )}
        {piece.purpose && (
          <>
            <dt>Purpose</dt>
            <dd>{piece.purpose}</dd>
          </>
        )}
        <dt>Written</dt>
        <dd>{new Date(piece.createdAt).toLocaleString()}</dd>
        <dt>Words</dt>
        <dd>{piece.wordCount}</dd>
      </dl>

      {projects.length > 0 && (
        <label className="mb-3 flex items-center gap-2 text-sm">
          <span className="text-stone-600 dark:text-stone-400">Project</span>
          <select
            className={`${inputClass} max-w-sm`}
            value={piece.projectId ?? ""}
            onChange={async (e) => {
              await assignPieceToProject(piece.id, e.target.value || null);
              reload();
            }}
          >
            <option value="">None</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="mb-6 flex items-center gap-2 text-sm">
        <span className="text-stone-600 dark:text-stone-400">Tags</span>
        <input
          className={`${inputClass} max-w-sm`}
          value={tagText}
          placeholder="comma, separated"
          onChange={(e) => setTagText(e.target.value)}
          onBlur={() => void update({ tags: tagText.split(",") })}
        />
      </label>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {piece.deletedAt ? (
          <>
            <Button
              onClick={async () => {
                await restorePiece(piece.id);
                reload();
              }}
            >
              Restore
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!window.confirm("Delete this piece and all its revisions for good?")) return;
                await deletePieceForever(piece.id);
                navigate("/library?trash=1");
              }}
            >
              Delete forever
            </Button>
          </>
        ) : (
          <>
            <Link
              to={`/library/${piece.id}/edit`}
              className="rounded bg-stone-900 px-3 py-1.5 text-sm text-white dark:bg-stone-100 dark:text-stone-900"
            >
              Edit
            </Link>
            <Button onClick={() => navigate("/today", { state: { revisePieceId: piece.id } })}>
              Revise (timed)
            </Button>
            <Button
              onClick={() =>
                void saveTextFile(
                  pieceFileName(piece),
                  pieceToMarkdown(piece, current?.body ?? "", mode?.name ?? piece.modeId),
                  [{ name: "Markdown", extensions: ["md"] }],
                )
              }
            >
              Export Markdown
            </Button>
            <Button aria-pressed={sharing} onClick={() => setSharing((s) => !s)}>
              Share for feedback
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                await trashPiece(piece.id);
                navigate("/library");
              }}
            >
              Move to trash
            </Button>
          </>
        )}
        {revisions.length > 1 && (
          <Button
            className="ml-auto"
            aria-pressed={comparing}
            onClick={() => setComparing((c) => !c)}
          >
            {comparing ? "Done comparing" : "Compare revisions"}
          </Button>
        )}
        {revisions.length > 1 && !comparing && (
          <label className="flex items-center gap-2 text-sm">
            Revision
            <select
              className={`${inputBase} w-auto`}
              value={shown?.id}
              onChange={(e) => setViewing(e.target.value)}
            >
              {[...revisions].reverse().map((r) => (
                <option key={r.id} value={r.id}>
                  {r.number}
                  {r.id === piece.currentRevisionId ? " (current)" : ""} ·{" "}
                  {new Date(r.createdAt).toLocaleDateString()}
                  {r.note ? ` · ${r.note}` : ""}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {sharing && !piece.deletedAt && (
        <SharePanel piece={piece} body={current?.body ?? ""} onClose={() => setSharing(false)} />
      )}

      {comparing ? (
        <RevisionCompare revisions={revisions} />
      ) : (
        <>
          {isOld && (
            <p className="mb-4 rounded bg-stone-200 px-3 py-2 text-sm dark:bg-stone-800">
              You're reading revision {shown.number}. The current text is revision {current.number}.
            </p>
          )}
          <div
            data-testid="piece-body"
            className="font-serif text-lg leading-relaxed whitespace-pre-wrap"
          >
            {shown?.body}
          </div>
        </>
      )}
      {!piece.deletedAt && <FeedbackSection pieceId={piece.id} revisions={revisions} />}
    </article>
  );
}
