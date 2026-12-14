/** Plans Markdown mirror updates: which files to write and remove (docs/features.md §10). */

export interface MirrorEntry {
  file: string;
  /** Changes whenever the piece's Markdown would. */
  fingerprint: string;
}

export type MirrorState = Record<string, MirrorEntry>;

export interface MirrorPiece {
  id: string;
  fileName: string;
  fingerprint: string;
}

export interface MirrorPlan {
  /** Pieces to (re)write, with the file each goes to. */
  write: { id: string; file: string }[];
  /** Files no longer backed by a piece (deleted, trashed or renamed). */
  remove: string[];
  next: MirrorState;
}

/**
 * Compares the pieces now with what was last mirrored. Two pieces that would
 * share a file name get the piece id appended so neither overwrites the other.
 */
export function planMirror(pieces: MirrorPiece[], state: MirrorState): MirrorPlan {
  const next: MirrorState = {};
  const taken = new Set<string>();
  const write: MirrorPlan["write"] = [];

  // keep existing file names stable first, so a new clash renames the newcomer
  const ordered = [...pieces].sort((a, b) => Number(!state[a.id]) - Number(!state[b.id]));
  for (const p of ordered) {
    let file = p.fileName;
    if (taken.has(file)) file = file.replace(/\.md$/, `-${p.id.slice(0, 8)}.md`);
    taken.add(file);
    next[p.id] = { file, fingerprint: p.fingerprint };
    const before = state[p.id];
    if (!before || before.file !== file || before.fingerprint !== p.fingerprint)
      write.push({ id: p.id, file });
  }

  const remove = Object.values(state)
    .map((e) => e.file)
    .filter((file) => !taken.has(file));
  return { write, remove: [...new Set(remove)], next };
}
