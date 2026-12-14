/**
 * Local style heuristics, run on demand (docs/features.md §7). They suggest,
 * never change text, and are deliberately simple: a likely-passive check will
 * have false positives, so messages say "likely".
 */
import { tokenize } from "./stem";

export type IssueKind = "passive" | "adverb" | "long-sentence" | "filler" | "repetition";

export interface StyleIssue {
  kind: IssueKind;
  from: number;
  to: number;
  message: string;
}

export interface StyleReport {
  issues: StyleIssue[];
  words: number;
  sentences: number;
  /** Flesch–Kincaid grade level, or null for very short texts. */
  grade: number | null;
  /** -ly adverbs per 100 words. */
  adverbsPer100: number;
}

export const LONG_SENTENCE = 35;
const REPEAT_WINDOW = 30;

const FILLERS = new Set([
  "very",
  "really",
  "just",
  "that",
  "quite",
  "actually",
  "basically",
  "rather",
  "somewhat",
]);
const BE = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "is",
  "get",
  "got",
  "gets",
  "gotten",
]);
const IRREGULAR_PARTICIPLES = new Set(
  "begun broken brought built bought caught chosen done drawn driven eaten fallen felt found forgotten forgiven frozen given gone grown heard held hidden hit hurt kept known laid led left lent lost made meant met paid put read ridden rung risen run said seen sold sent set shaken shot shown shut sung sunk sat slept spoken spent stood stolen struck sworn swept swum taken taught torn told thought thrown understood woken worn won written".split(
    " ",
  ),
);
/** -ly words that aren't adverbs. */
const NOT_ADVERBS = new Set(
  "family only early daily weekly monthly yearly holy ugly lovely lonely friendly likely silly belly bully jelly rally reply supply apply fly july italy assembly anomaly melancholy oily curly hilly costly deadly elderly orderly kindly lively manly".split(
    " ",
  ),
);
/** Common words not worth flagging as repeated. */
const STOP = new Set(
  "the a an and or but of to in on at by for with from as is was were be been are it its this that these those he she they we you i me him her them us my his their our your not no so if then than there here what which who when where how all any some one into out up down over about after before just very".split(
    " ",
  ),
);

export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  const groups = w
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "")
    .match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Sentence spans: split on . ! ? (followed by space/end) and blank lines. */
export function splitSentences(text: string): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  const re = /[^.!?\n]+(?:[.!?]+["'”’)]*|\n|$)/g;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (!/[\p{L}\d]/u.test(trimmed)) continue;
    const from = m.index! + lead;
    out.push({ from, to: from + trimmed.length });
  }
  return out;
}

function isParticiple(word: string): boolean {
  const w = word.toLowerCase();
  return (w.length > 4 && w.endsWith("ed")) || IRREGULAR_PARTICIPLES.has(w);
}

export function checkStyle(text: string): StyleReport {
  const tokens = tokenize(text);
  const sentences = splitSentences(text);
  const issues: StyleIssue[] = [];

  // passive: a form of "be"/"get", optionally one -ly adverb, then a participle
  for (let i = 0; i < tokens.length - 1; i++) {
    if (!BE.has(tokens[i]!.word.toLowerCase())) continue;
    let j = i + 1;
    if (tokens[j]!.word.toLowerCase().endsWith("ly") && j + 1 < tokens.length) j++;
    const p = tokens[j]!;
    if (isParticiple(p.word) && !/[.!?\n]/.test(text.slice(tokens[i]!.to, p.from))) {
      issues.push({
        kind: "passive",
        from: tokens[i]!.from,
        to: p.to,
        message: `Likely passive voice: “${text.slice(tokens[i]!.from, p.to)}”. Who does the action?`,
      });
    }
  }

  let adverbs = 0;
  const lastSeen = new Map<string, number>();
  tokens.forEach((t, i) => {
    const w = t.word.toLowerCase();
    if (w.length > 4 && w.endsWith("ly") && !NOT_ADVERBS.has(w) && !FILLERS.has(w)) {
      adverbs++;
      issues.push({
        kind: "adverb",
        from: t.from,
        to: t.to,
        message: `Adverb “${t.word}”: could a stronger verb do the work?`,
      });
    }
    if (FILLERS.has(w)) {
      issues.push({
        kind: "filler",
        from: t.from,
        to: t.to,
        message: `“${t.word}” is often filler. Does the sentence need it?`,
      });
    }
    if (!STOP.has(w) && w.length > 3) {
      const prev = lastSeen.get(w);
      if (prev !== undefined && i - prev <= REPEAT_WINDOW) {
        issues.push({
          kind: "repetition",
          from: t.from,
          to: t.to,
          message: `“${t.word}” was used just before.`,
        });
      }
      lastSeen.set(w, i);
    }
  });

  let totalWords = 0;
  for (const s of sentences) {
    const n = tokenize(text.slice(s.from, s.to)).length;
    totalWords += n;
    if (n > LONG_SENTENCE) {
      issues.push({
        kind: "long-sentence",
        from: s.from,
        to: s.to,
        message: `Long sentence (${n} words). Could it be split?`,
      });
    }
  }

  const words = tokens.length;
  const syllables = tokens.reduce((n, t) => n + countSyllables(t.word), 0);
  const grade =
    words >= 30 && sentences.length
      ? Math.round(
          (0.39 * (totalWords / sentences.length) + 11.8 * (syllables / words) - 15.59) * 10,
        ) / 10
      : null;

  issues.sort((a, b) => a.from - b.from || a.to - b.to);
  return {
    issues,
    words,
    sentences: sentences.length,
    grade,
    adverbsPer100: words ? Math.round((adverbs / words) * 1000) / 10 : 0,
  };
}
