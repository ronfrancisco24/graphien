/**
 * A light stemmer for matching a target word in its common inflections:
 * illuminate / illuminated / illuminates / illuminating, shimmer / shimmering,
 * glean / gleaned, luminous, scrutinize / scrutinizing, trudge / trudged.
 * Not a full Porter stemmer: good enough to tick off "did I use this word".
 */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[’']s$/, "");
  if (w.length <= 3) return w;
  const rules: [RegExp, string][] = [
    [/ies$/, "y"],
    [/ied$/, "y"],
    [/(ss)es$/, "$1"],
    [/([sxz]|ch|sh)es$/, "$1"],
    [/ing$/, ""],
    [/ed$/, ""],
    [/ly$/, ""],
    [/s$/, ""],
  ];
  for (const [re, rep] of rules) {
    if (re.test(w) && w.replace(re, rep).length >= 3) {
      w = w.replace(re, rep);
      break;
    }
  }
  // trudg(e) / trudg(ed); stopp(ed) → stop
  w = w.replace(/e$/, "");
  w = w.replace(/([^aeiouslz])\1$/, "$1");
  return w;
}

/** Words in the text as {word, from, to} offsets. */
export function tokenize(text: string): { word: string; from: number; to: number }[] {
  const out: { word: string; from: number; to: number }[] = [];
  for (const m of text.matchAll(/[\p{L}]+(?:['’][\p{L}]+)*/gu)) {
    out.push({ word: m[0], from: m.index!, to: m.index! + m[0].length });
  }
  return out;
}

/** Where each target word (by stem) appears in the text. */
export function findUsages(
  text: string,
  targets: string[],
): Map<string, { from: number; to: number }[]> {
  const byStem = new Map(targets.map((t) => [stem(t), t]));
  const found = new Map<string, { from: number; to: number }[]>(targets.map((t) => [t, []]));
  for (const tok of tokenize(text)) {
    const target = byStem.get(stem(tok.word));
    if (target) found.get(target)!.push({ from: tok.from, to: tok.to });
  }
  return found;
}
