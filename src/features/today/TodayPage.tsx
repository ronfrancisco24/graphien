import { useState } from "react";
import { Editor } from "../../editor/Editor";
import { createPiece } from "../../data/repos/pieces";
import { useSetting } from "../settings/useSetting";

/**
 * Phase 0: a bare editor that can save a piece, to exercise the stack end to end.
 * Session setup, timer and reflection arrive in Phase 1.
 */
export function TodayPage() {
  const [vim, setVim] = useSetting("editor.vim");
  const [text, setText] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);

  async function save() {
    if (!text.trim()) return;
    const title = text.trim().split("\n")[0]!.replace(/^#+\s*/, "").slice(0, 80);
    await createPiece({ title, modeId: "journal", body: text });
    setSaved(title);
    setText("");
    setEditorKey((k) => k + 1);
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-stone-200 px-4 py-2 dark:border-stone-800">
        <h1 className="font-serif text-lg font-semibold">Today</h1>
        {saved && <span className="text-sm text-stone-500">Saved “{saved}”</span>}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={vim} onChange={(e) => setVim(e.target.checked)} />
          Vim
        </label>
        <button
          type="button"
          onClick={save}
          disabled={!text.trim()}
          className="rounded bg-stone-900 px-3 py-1 text-sm text-white disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900"
        >
          Save piece
        </button>
      </header>
      <div className="min-h-0 flex-1">
        <Editor
          key={editorKey}
          vimEnabled={vim}
          onChange={setText}
          placeholder="Start writing…"
        />
      </div>
    </div>
  );
}
