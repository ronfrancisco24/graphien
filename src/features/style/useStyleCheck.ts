import { useCallback, useMemo, useRef, useState } from "react";
import type { EditorHandle } from "../../editor/Editor";
import { checkStyle, type StyleIssue, type StyleReport } from "../../lib/styleCheck";

/** Runs style checks on demand for an editor and tracks whether they're out of date. */
export function useStyleCheck(body: string) {
  const editor = useRef<EditorHandle | null>(null);
  const [checked, setChecked] = useState<{ text: string; report: StyleReport } | null>(null);
  const run = useCallback(() => setChecked({ text: body, report: checkStyle(body) }), [body]);
  const close = useCallback(() => setChecked(null), []);
  const jump = useCallback((i: StyleIssue) => editor.current?.select(i.from, i.to), []);
  const issues = useMemo(() => checked?.report.issues ?? null, [checked]);
  return { editor, checked, stale: !!checked && checked.text !== body, issues, run, close, jump };
}
