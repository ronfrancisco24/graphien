import { useState } from "react";
import type { Piece } from "../../data/types";
import { pieceToShareHtml, pieceToShareMarkdown } from "../../lib/share";
import { slugify } from "../../lib/markdown";
import { saveTextFile } from "../../platform/files";
import { Button, Field, inputClass } from "../../components/ui";

/** Saves a clean copy of a piece to send to a reader. Nothing is sent anywhere. */
export function SharePanel({
  piece,
  body,
  onClose,
}: {
  piece: Piece;
  body: string;
  onClose: () => void;
}) {
  const [questions, setQuestions] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const input = {
    title: piece.title,
    body,
    audience: piece.audience,
    purpose: piece.purpose,
    questions: questions.split("\n"),
  };
  const name = slugify(piece.title) || "piece";

  async function save(kind: "html" | "md") {
    const ok =
      kind === "html"
        ? await saveTextFile(`${name}.html`, pieceToShareHtml(input), [
            { name: "Web page", extensions: ["html"] },
          ])
        : await saveTextFile(`${name}.md`, pieceToShareMarkdown(input), [
            { name: "Markdown", extensions: ["md"] },
          ]);
    if (ok)
      setSaved(kind === "html" ? "Saved. Open it in a browser to print it as a PDF." : "Saved.");
  }

  return (
    <section
      aria-label="Share for feedback"
      className="mb-6 rounded border border-stone-200 p-4 dark:border-stone-800"
    >
      <div className="mb-2 flex items-center">
        <h2 className="font-semibold">Share for feedback</h2>
        <Button variant="ghost" className="ml-auto" aria-label="Close sharing" onClick={onClose}>
          ✕
        </Button>
      </div>
      <p className="mb-3 text-sm text-stone-500">
        Saves a clean copy of the current revision to send to a reader. When they reply, add what
        they said below as feedback items.
      </p>
      <Field label="Questions for your reader (one per line, optional)" htmlFor="share-questions">
        <textarea
          id="share-questions"
          rows={3}
          className={inputClass}
          placeholder="Does the opening make you want to keep reading?"
          value={questions}
          onChange={(e) => setQuestions(e.target.value)}
        />
      </Field>
      <div className="flex items-center gap-2">
        <Button variant="primary" onClick={() => void save("html")}>
          Save as web page
        </Button>
        <Button onClick={() => void save("md")}>Save as Markdown</Button>
        {saved && (
          <span role="status" className="text-sm text-stone-600">
            {saved}
          </span>
        )}
      </div>
    </section>
  );
}
