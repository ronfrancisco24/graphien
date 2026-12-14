import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView, type DecorationSet } from "@codemirror/view";

export interface IssueMark {
  from: number;
  to: number;
  kind: string;
  message: string;
}

export const setIssueMarks = StateEffect.define<IssueMark[]>();

/** Underlines for style-check issues. They follow the text as it's edited. */
export const issueMarks = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    let next = marks.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(setIssueMarks)) {
        const len = tr.state.doc.length;
        next = Decoration.set(
          e.value
            .filter((m) => m.from < m.to && m.to <= len)
            .map((m) =>
              Decoration.mark({
                class: `cm-issue cm-issue-${m.kind}`,
                attributes: { title: m.message },
              }).range(m.from, m.to),
            ),
          true,
        );
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});
