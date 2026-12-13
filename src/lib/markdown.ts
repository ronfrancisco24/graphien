import type { Piece } from "../data/types";

/** "A Morning Walk!" → "a-morning-walk" */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "untitled";
}

const yamlString = (s: string) => JSON.stringify(s); // JSON strings are valid YAML

/** A piece as Markdown with YAML front matter. */
export function pieceToMarkdown(piece: Piece, body: string, modeName: string): string {
  const meta: [string, string | undefined][] = [
    ["title", yamlString(piece.title)],
    ["mode", yamlString(modeName)],
    ["prompt", piece.promptText ? yamlString(piece.promptText) : undefined],
    ["audience", piece.audience ? yamlString(piece.audience) : undefined],
    ["purpose", piece.purpose ? yamlString(piece.purpose) : undefined],
    ["tags", piece.tags.length ? `[${piece.tags.map(yamlString).join(", ")}]` : undefined],
    ["favorite", piece.favorite ? "true" : undefined],
    ["created", piece.createdAt],
    ["updated", piece.updatedAt],
  ];
  const front = meta
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  return `---\n${front}\n---\n\n${body.trim()}\n`;
}

/** "2026-12-14-a-morning-walk.md" */
export function pieceFileName(piece: Piece): string {
  return `${piece.createdAt.slice(0, 10)}-${slugify(piece.title)}.md`;
}
