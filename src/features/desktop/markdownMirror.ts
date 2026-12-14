import { useEffect, useState } from "react";
import { getRevision, listPieces } from "../../data/repos/pieces";
import { getSetting, setSetting } from "../../data/repos/settings";
import { getMode } from "../../content/modes";
import { pieceFileName, pieceToMarkdown } from "../../lib/markdown";
import { planMirror, type MirrorState } from "../../lib/mirror";
import { desktop } from "../../platform/desktop";

/** Last sync result, shown in Settings. */
let status: string | null = null;
const listeners = new Set<(s: string | null) => void>();
function setStatus(s: string | null) {
  status = s;
  listeners.forEach((l) => l(s));
}
export function useMirrorStatus() {
  const [s, setS] = useState(status);
  useEffect(() => {
    listeners.add(setS);
    return () => void listeners.delete(setS);
  }, []);
  return s;
}

/**
 * Brings the mirror folder up to date: writes new and changed pieces, removes
 * files of pieces that were trashed, deleted or renamed. Only what succeeded
 * is remembered, so a failure is retried next time.
 */
export async function syncMirror(folder: string): Promise<void> {
  const state = await getSetting("mirror.state");
  const pieces = await listPieces();
  const plan = planMirror(
    pieces.map((p) => ({
      id: p.id,
      fileName: pieceFileName(p),
      fingerprint: [p.currentRevisionId, p.title, p.tags.join(","), p.favorite, p.modeId].join("|"),
    })),
    state,
  );
  const saved: MirrorState = { ...plan.next };
  const errors: string[] = [];

  for (const { id, file } of plan.write) {
    try {
      const piece = pieces.find((p) => p.id === id)!;
      const rev = piece.currentRevisionId ? await getRevision(piece.currentRevisionId) : null;
      const md = pieceToMarkdown(
        piece,
        rev?.body ?? "",
        getMode(piece.modeId)?.name ?? piece.modeId,
      );
      await desktop.mirrorWrite(folder, file, md);
    } catch (e) {
      errors.push(String(e));
      if (state[id]) saved[id] = state[id];
      else delete saved[id];
    }
  }
  for (const file of plan.remove) {
    try {
      await desktop.mirrorRemove(folder, file);
    } catch (e) {
      errors.push(String(e));
      saved[`removed:${file}`] = { file, fingerprint: "" }; // retried next sync
    }
  }
  if (plan.write.length || plan.remove.length) await setSetting("mirror.state", saved);
  if (errors.length) throw new Error(errors[0]);
}

const EVERY_MS = 20_000;

/** Keeps the mirror folder in sync while the app runs (desktop only). */
export function useMarkdownMirror(folder: string) {
  useEffect(() => {
    if (!folder) return;
    let running = false;
    const run = async () => {
      if (running) return;
      running = true;
      try {
        await syncMirror(folder);
        setStatus(`Up to date · ${new Date().toLocaleTimeString()}`);
      } catch (e) {
        setStatus(`Couldn't update the mirror: ${String(e)}`);
      } finally {
        running = false;
      }
    };
    void run();
    const id = setInterval(() => void run(), EVERY_MS);
    return () => clearInterval(id);
  }, [folder]);
}
