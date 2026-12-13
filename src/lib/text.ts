/** The last `n` non-empty paragraphs, trimmed to about `maxChars` from the end. */
export function lastParagraphs(text: string, n = 2, maxChars = 700): string {
  const paras = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const tail = paras.slice(-n).join("\n\n");
  if (tail.length <= maxChars) return tail;
  const cut = tail.slice(tail.length - maxChars);
  const space = cut.indexOf(" ");
  return `…${space >= 0 ? cut.slice(space + 1) : cut}`;
}
