import { EditorState, type Extension } from "@codemirror/state";

export const STRICT_NOTICE = "Strict mode: no deleting. Keep going.";

/**
 * Strict mode (docs/features.md §1, §9.1): rejects any change that removes
 * text, whatever caused it: Backspace/Delete, vim d c x s X D C, cut, typing
 * over a selection, or undoing typed text. Insertions and motions still work.
 */
export function noDeleting(onBlocked: () => void): Extension {
  return EditorState.transactionFilter.of((tr) => {
    if (!tr.docChanged) return tr;
    let deletes = false;
    tr.changes.iterChanges((fromA, toA) => {
      if (toA > fromA) deletes = true;
    });
    if (!deletes) return tr;
    onBlocked();
    // keep any selection move (e.g. vim leaving the cursor), drop the change
    return tr.selection ? { selection: tr.startState.selection } : [];
  });
}
