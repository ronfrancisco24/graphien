import { useEffect, useMemo, useRef, useState } from "react";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView, keymap, lineNumbers, placeholder as cmPlaceholder } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { getCM, vim } from "@replit/codemirror-vim";
import { countWords } from "../lib/wordCount";
import { highlightWords as highlightWordsExt } from "./highlightWords";
import { issueMarks, setIssueMarks, type IssueMark } from "./issueMarks";
import { noDeleting as noDeletingExt, STRICT_NOTICE } from "./noDeleting";
import { focusMode as focusModeExt, typewriter as typewriterExt } from "./focus";
import {
  applyVimMappings,
  bindVimTarget,
  parseVimrc,
  registerVimCommands,
  type EditorCommands,
  type EditorToggle,
} from "./vim";

export type { EditorCommands } from "./vim";
export type { IssueMark } from "./issueMarks";

/** Lets a parent move the cursor (e.g. jump to a style issue). */
export interface EditorHandle {
  select(from: number, to: number): void;
}
export type VimMode = "normal" | "insert" | "visual" | "replace";

export interface EditorProps {
  initialValue?: string;
  vimEnabled: boolean;
  /** j/k move by wrapped (display) line. */
  displayLines?: boolean;
  /** User mappings, one per line. */
  vimrc?: string;
  relativeNumbers?: boolean;
  onRelativeNumbersChange?: (on: boolean) => void;
  placeholder?: string;
  commands?: EditorCommands;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  /** Extra items for the status bar (timer, targets). */
  status?: React.ReactNode;
  /** Words to highlight wherever they're used (vocabulary targets). */
  highlightWords?: string[];
  /** Style-check issues to underline (null clears them). */
  issues?: IssueMark[] | null;
  handleRef?: React.RefObject<EditorHandle | null>;
  /** Strict mode: text can be added but not deleted. */
  noDeleting?: boolean;
  /** Dim all but the current paragraph. */
  focusMode?: boolean;
  /** Keep the cursor's line in the middle. */
  typewriter?: boolean;
  /** :focus / :typewriter in vim. */
  onToggle?: (option: EditorToggle) => void;
}

/** Relative line-number gutter; rebuilt when the cursor moves to another line. */
function relativeGutter(): Extension {
  return lineNumbers({
    formatNumber: (n, state) => {
      const current = state.doc.lineAt(state.selection.main.head).number;
      return n === current ? String(n) : String(Math.abs(n - current));
    },
  });
}

/**
 * The single writing surface (docs/architecture.md "Editor and vim").
 * Vim must be the first extension so its keymap wins over the defaults.
 */
export function Editor({
  initialValue = "",
  vimEnabled,
  displayLines = true,
  vimrc = "",
  relativeNumbers = false,
  onRelativeNumbersChange,
  placeholder,
  commands,
  onChange,
  onBlur,
  status,
  highlightWords = [],
  issues = null,
  handleRef,
  noDeleting = false,
  focusMode = false,
  typewriter = false,
  onToggle,
}: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const docRef = useRef(initialValue);
  const gutter = useRef(new Compartment());
  const highlights = useRef(new Compartment());
  const strict = useRef(new Compartment());
  const focusComp = useRef(new Compartment());
  const typewriterComp = useRef(new Compartment());
  const highlightKey = highlightWords.join("\u0000");
  const callbacks = useRef({
    onChange,
    onBlur,
    commands,
    onRelativeNumbersChange,
    relativeNumbers,
    onToggle,
  });
  const [words, setWords] = useState(() => countWords(initialValue));
  const [mode, setMode] = useState<VimMode>("normal");
  const [message, setMessage] = useState<string | null>(null);
  const vimrcParsed = useMemo(() => parseVimrc(vimrc), [vimrc]);
  const mappingErrors = vimrcParsed.errors;

  useEffect(() => {
    callbacks.current = {
      onChange,
      onBlur,
      commands,
      onRelativeNumbersChange,
      relativeNumbers,
      onToggle,
    };
  });

  // Rebuild the view when vim is toggled, keeping the current text.
  useEffect(() => {
    if (!hostRef.current) return;
    let lastLine = -1;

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
          gutter.current.of([]),
          highlights.current.of([]),
          issueMarks,
          strict.current.of([]),
          focusComp.current.of([]),
          typewriterComp.current.of([]),
          EditorView.contentAttributes.of({ "aria-label": "Writing area" }),
          EditorView.domEventHandlers({ blur: () => void callbacks.current.onBlur?.() }),
          ...(placeholder ? [cmPlaceholder(placeholder)] : []),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              const text = u.state.doc.toString();
              docRef.current = text;
              setWords(countWords(text));
              callbacks.current.onChange?.(text);
            }
            if (callbacks.current.relativeNumbers && (u.selectionSet || u.docChanged)) {
              const line = u.state.doc.lineAt(u.state.selection.main.head).number;
              if (line !== lastLine) {
                lastLine = line;
                // can't dispatch during an update
                queueMicrotask(() =>
                  u.view.dispatch({ effects: gutter.current.reconfigure(relativeGutter()) }),
                );
              }
            }
          }),
        ],
      }),
    });
    viewRef.current = view;

    let unbind = () => {};
    if (vimEnabled) {
      registerVimCommands();
      getCM(view)?.on("vim-mode-change", (e: { mode: string }) => setMode(e.mode as VimMode));
      unbind = bindVimTarget({
        commands: new Proxy({} as EditorCommands, {
          get: (_, key: keyof EditorCommands) => callbacks.current.commands?.[key],
        }),
        notify: setMessage,
        relativeNumbers: () => callbacks.current.relativeNumbers,
        setRelativeNumbers: (on) => callbacks.current.onRelativeNumbersChange?.(on),
        toggle: (option) => callbacks.current.onToggle?.(option),
      });
    }
    view.focus();
    return () => {
      unbind();
      view.destroy();
      viewRef.current = null;
      setMode("normal"); // a rebuilt vim editor starts in normal mode
    };
  }, [vimEnabled, placeholder]);

  // Mappings are global to vim; reapply when settings change.
  useEffect(() => {
    if (vimEnabled) applyVimMappings(displayLines, vimrcParsed.mappings);
  }, [vimEnabled, displayLines, vimrcParsed]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: gutter.current.reconfigure(relativeNumbers ? relativeGutter() : []),
    });
  }, [relativeNumbers, vimEnabled]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: [
        focusComp.current.reconfigure(focusMode ? focusModeExt() : []),
        typewriterComp.current.reconfigure(typewriter ? typewriterExt() : []),
      ],
    });
  }, [focusMode, typewriter, vimEnabled]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: strict.current.reconfigure(
        noDeleting ? noDeletingExt(() => queueMicrotask(() => setMessage(STRICT_NOTICE))) : [],
      ),
    });
  }, [noDeleting, vimEnabled]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: setIssueMarks.of(issues ?? []) });
  }, [issues, vimEnabled]);

  useEffect(() => {
    if (!handleRef) return;
    handleRef.current = {
      select(from, to) {
        const view = viewRef.current;
        if (!view) return;
        const len = view.state.doc.length;
        view.dispatch({
          selection: { anchor: Math.min(from, len), head: Math.min(to, len) },
          effects: EditorView.scrollIntoView(Math.min(from, len), { y: "center" }),
        });
        view.focus();
      },
    };
    return () => {
      handleRef.current = null;
    };
  }, [handleRef]);

  useEffect(() => {
    const words = highlightKey ? highlightKey.split("\u0000") : [];
    viewRef.current?.dispatch({
      effects: highlights.current.reconfigure(words.length ? highlightWordsExt(words) : []),
    });
  }, [highlightKey, vimEnabled]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 2500);
    return () => clearTimeout(t);
  }, [message]);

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
        {message && <span data-testid="editor-message">{message}</span>}
        {vimEnabled && mappingErrors.length > 0 && !message && (
          <span className="text-red-600" title={mappingErrors.join("\n")}>
            {mappingErrors.length} vim mapping line(s) not understood
          </span>
        )}
        <span className="ml-auto flex items-center gap-4">
          {status}
          <span data-testid="word-count">
            {words} {words === 1 ? "word" : "words"}
          </span>
        </span>
      </div>
    </div>
  );
}
