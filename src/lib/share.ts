/** Clean copies of a piece to send to readers for feedback (docs/features.md §8). */

export interface ShareInput {
  title: string;
  body: string;
  audience?: string | null;
  purpose?: string | null;
  /** What the writer wants the reader to look at. */
  questions?: string[];
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const paragraphs = (body: string) =>
  body
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** A standalone HTML page with no scripts or external resources; prints cleanly to PDF. */
export function pieceToShareHtml(input: ShareInput): string {
  const context = [
    input.audience ? `<p><strong>Written for:</strong> ${escapeHtml(input.audience)}</p>` : "",
    input.purpose ? `<p><strong>Meant to:</strong> ${escapeHtml(input.purpose)}</p>` : "",
  ].join("");
  const questions = input.questions?.filter((q) => q.trim()) ?? [];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(input.title)}</title>
<style>
  body { font: 18px/1.65 Georgia, "Iowan Old Style", serif; color: #1c1917; max-width: 38em; margin: 3em auto; padding: 0 1.25em; }
  h1 { font-size: 1.8em; line-height: 1.2; margin-bottom: 0.5em; }
  .context, .ask { font: 15px/1.5 system-ui, sans-serif; color: #44403c; background: #f5f5f4; padding: 0.75em 1em; border-radius: 6px; }
  .context p { margin: 0.25em 0; }
  .ask { margin-top: 3em; }
  article p { margin: 0 0 1em; }
  @media print { body { margin: 0; max-width: none; } .context, .ask { background: none; border: 1px solid #d6d3d1; } }
</style>
</head>
<body>
<h1>${escapeHtml(input.title)}</h1>
${context ? `<div class="context">${context}</div>\n` : ""}<article>
${paragraphs(input.body)
  .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>\n")}</p>`)
  .join("\n")}
</article>
<div class="ask">
<p><strong>I'd love your feedback.</strong> What worked? Where did you lose interest or get confused?</p>
${questions.length ? `<ol>\n${questions.map((q) => `<li>${escapeHtml(q.trim())}</li>`).join("\n")}\n</ol>\n` : ""}</div>
</body>
</html>
`;
}

/** The same as plain Markdown, for pasting into an email or a doc. */
export function pieceToShareMarkdown(input: ShareInput): string {
  const lines = [`# ${input.title}`, ""];
  if (input.audience) lines.push(`*Written for:* ${input.audience}  `);
  if (input.purpose) lines.push(`*Meant to:* ${input.purpose}`);
  if (input.audience || input.purpose) lines.push("");
  lines.push(
    paragraphs(input.body).join("\n\n"),
    "",
    "---",
    "",
    "I'd love your feedback. What worked? Where did you lose interest or get confused?",
  );
  const questions = input.questions?.filter((q) => q.trim()) ?? [];
  if (questions.length) lines.push("", ...questions.map((q, i) => `${i + 1}. ${q.trim()}`));
  return `${lines.join("\n")}\n`;
}
