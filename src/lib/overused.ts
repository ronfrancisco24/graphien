import { CRUTCH_WORDS } from "../content/vocab/crutchWords";
import { tokenize } from "./stem";

export interface OverusedWord {
  word: string;
  count: number;
  /** Uses per 1,000 words of your writing. */
  per1000: number;
  /** How many pieces use it. */
  pieces: number;
  suggestion: string;
}

/**
 * Crutch words you use often across your library: at least `minPer1000` per
 * thousand words and in at least `minPieces` pieces. Most used first.
 */
export function findOverused(texts: string[], minPer1000 = 2, minPieces = 2): OverusedWord[] {
  const counts = new Map<string, { count: number; pieces: number }>();
  let total = 0;
  for (const text of texts) {
    const seen = new Set<string>();
    for (const { word } of tokenize(text)) {
      total++;
      const w = word.toLowerCase();
      if (!(w in CRUTCH_WORDS)) continue;
      const c = counts.get(w) ?? { count: 0, pieces: 0 };
      c.count++;
      if (!seen.has(w)) {
        c.pieces++;
        seen.add(w);
      }
      counts.set(w, c);
    }
  }
  if (total === 0) return [];
  return [...counts]
    .map(([word, c]) => ({
      word,
      count: c.count,
      pieces: c.pieces,
      per1000: Math.round((c.count / total) * 10000) / 10,
      suggestion: CRUTCH_WORDS[word]!,
    }))
    .filter((w) => w.per1000 >= minPer1000 && w.pieces >= minPieces)
    .sort((a, b) => b.per1000 - a.per1000 || a.word.localeCompare(b.word));
}
