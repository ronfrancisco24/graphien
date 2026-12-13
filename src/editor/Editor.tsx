import { useEffect, useRef, useState } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder as cmPlaceholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { getCM, vim } from "@replit/codemirror-vim";
import { countWords } from "../lib/wordCount";

export type VimMode = "normal" | "insert" | "visual" | "replace";

interface EditorProps {
  initialValue?: string;
  vimEnabled: boolean;
  placeholder?: string;
  onChange?: (value: string) => void;
}

/**
 * The single writing surface (docs/architecture.md "Editor and vim").
 * Vim must be the first extension so its keymap wins over the defaults.
 */
export function Editor({ initialValue = "", vimEnabled, placeholder, onChange }: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const docRef = useRef(initialValue);
  const onChangeRef = useRef(onChange);
  const [words, setWords] = useState(() => countWords(initialValue));
  const [mode, setMode] = useState<VimMode>("normal");

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Rebuild the view when vim is toggled, keeping the current text.
  useEffect(() => {
    if (!hostRef.current) return;

    const view = new EditorView({
      parent: hostRef.current,
      state: EditorState.create({
        doc: docRef.current,
        extensions: [
          ...(vimEnabled ? [vim({ status: false })] : []),
          history(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          markdown(),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ "aria-label": "Writing area" }),
          ...(placeholder ? [cmPlaceholder(placeholder)] : []),
          EditorView.updateListener.of((u) => {
            if (!u.docChanged) return;
            const text = u.state.doc.toString();
            docRef.current = text;
            setWords(countWords(text));
            onChangeRef.current?.(text);
          }),
        ],
      }),
    });

    if (vimEnabled) {
      getCM(view)?.on("vim-mode-change", (e: { mode: string }) => setMode(e.mode as VimMode));
    }
    view.focus();
    return () => {
      view.destroy();
      setMode("normal"); // a rebuilt vim editor starts in normal mode
    };
  }, [vimEnabled, placeholder]);

  return (
    <div className="flex h-full flex-col">
      <div ref={hostRef} className="min-h-0 flex-1" data-testid="editor" />
      <div
        className="flex items-center gap-4 border-t border-stone-200 px-4 py-1.5 font-mono text-xs text-stone-500 dark:border-stone-800"
        role="status"
      >
        {vimEnabled && (
          <span data-testid="vim-mode" className="font-semibold text-amber-700 dark:text-amber-400">
            -- {mode.toUpperCase()} --
          </span>
        )}
        <span className="ml-auto" data-testid="word-count">
          {words} {words === 1 ? "word" : "words"}
        </span>
      </div>
    </div>
  );
}
