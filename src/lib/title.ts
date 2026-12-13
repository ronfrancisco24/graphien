/** Default title: the first line of the text (without markdown heading marks), else the fallback. */
export function suggestTitle(body: string, fallback: string): string {
  const firstLine =
    body
      .trim()
      .split("\n")[0]
      ?.replace(/^#+\s*/, "")
      .trim() ?? "";
  const source = firstLine || fallback.trim() || "Untitled";
  return source.length > 80 ? `${source.slice(0, 77)}…` : source;
}
