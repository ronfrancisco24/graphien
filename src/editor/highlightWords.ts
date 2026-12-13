import { RangeSetBuilder } from "@codemirror/state";
import {
  Decoration,
  ViewPlugin,
  type DecorationSet,
  type EditorView,
  type ViewUpdate,
} from "@codemirror/view";
import { findUsages } from "../lib/stem";

const mark = Decoration.mark({ class: "cm-vocab-hit" });

/** Highlights every use of the given words (any inflection) in the editor. */
export function highlightWords(words: string[]) {
  const build = (view: EditorView): DecorationSet => {
    const ranges = [...findUsages(view.state.doc.toString(), words).values()]
      .flat()
      .sort((a, b) => a.from - b.from);
    const builder = new RangeSetBuilder<Decoration>();
    for (const r of ranges) builder.add(r.from, r.to, mark);
    return builder.finish();
  };
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      constructor(view: EditorView) {
        this.decorations = build(view);
      }
      update(u: ViewUpdate) {
        if (u.docChanged) this.decorations = build(u.view);
      }
    },
    { decorations: (v) => v.decorations },
  );
}
