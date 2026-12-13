import { diffWordsWithSpace } from "diff";

export interface DiffPart {
  text: string;
  kind: "same" | "added" | "removed";
}

export interface DiffStats {
  added: number;
  removed: number;
}

/** Word-level diff between two revisions' text. */
export function diffRevisions(
  before: string,
  after: string,
): { parts: DiffPart[]; stats: DiffStats } {
  const parts = diffWordsWithSpace(before, after).map((c): DiffPart => ({
    text: c.value,
    kind: c.added ? "added" : c.removed ? "removed" : "same",
  }));
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  return {
    parts,
    stats: {
      added: parts.filter((p) => p.kind === "added").reduce((n, p) => n + words(p.text), 0),
      removed: parts.filter((p) => p.kind === "removed").reduce((n, p) => n + words(p.text), 0),
    },
  };
}
