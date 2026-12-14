import { useCallback } from "react";
import type { EditorToggle } from "../../editor/vim";
import { useSetting } from "./useSetting";

/** The user's editor settings, as props for <Editor>. */
export function useEditorSettings() {
  const [vimEnabled] = useSetting("editor.vim");
  const [displayLines] = useSetting("editor.vimDisplayLines");
  const [vimrc] = useSetting("editor.vimrc");
  const [relativeNumbers, onRelativeNumbersChange] = useSetting("editor.relativeNumbers");
  const [focusMode, setFocusMode] = useSetting("editor.focusMode");
  const [typewriter, setTypewriter] = useSetting("editor.typewriter");
  const onToggle = useCallback(
    (option: EditorToggle) =>
      option === "focus" ? setFocusMode(!focusMode) : setTypewriter(!typewriter),
    [focusMode, typewriter, setFocusMode, setTypewriter],
  );
  return {
    vimEnabled,
    displayLines,
    vimrc,
    relativeNumbers,
    onRelativeNumbersChange,
    focusMode,
    typewriter,
    onToggle,
  };
}
