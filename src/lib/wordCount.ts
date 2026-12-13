/**
 * Counts words the way a writer would: runs of letters/digits, allowing
 * internal apostrophes and hyphens ("don't", "well-known" = 1 word each).
 * Markdown symbols on their own (#, *, -) are not words.
 */
export function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}
