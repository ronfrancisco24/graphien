import { RangeSetBuilder, type Extension, type Text } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  ViewPlugin,
  type DecorationSet,
  type ViewUpdate,
} from "@codemirror/view";

const dim = Decoration.line({ class: "cm-dimmed" });

/** Line numbers [first, last] of the paragraph (run of non-blank lines) around `line`. */
export function paragraphAt(doc: Text, line: number): [number, number] {
  const blank = (n: number) => doc.line(n).text.trim() === "";
  if (blank(line)) return [line, line];
  let first = line;
  let last = line;
  while (first > 1 && !blank(first - 1)) first--;
  while (last < doc.lines && !blank(last + 1)) last++;
  return [first, last];
}

/** Focus mode: dims everything but the paragraph the cursor is in. */
export function focusMode(): Extension {
  const build = (view: EditorView): DecorationSet => {
    const { doc } = view.state;
    const [first, last] = paragraphAt(doc, doc.lineAt(view.state.selection.main.head).number);
    const b = new RangeSetBuilder<Decoration>();
    for (const { from, to } of view.visibleRanges) {
      for (let pos = from; pos <= to;) {
        const line = doc.lineAt(pos);
        if (line.number < first || line.number > last) b.add(line.from, line.from, dim);
        pos = line.to + 1;
      }
    }
    return b.finish();
  };
  return [
    ViewPlugin.fromClass(
      class {
        decorations: DecorationSet;
        constructor(view: EditorView) {
          this.decorations = build(view);
        }
        update(u: ViewUpdate) {
          if (u.docChanged || u.selectionSet || u.viewportChanged) this.decorations = build(u.view);
        }
      },
      { decorations: (v) => v.decorations },
    ),
  ];
}

/** Typewriter scrolling: keeps the cursor's line in the middle of the editor. */
export function typewriter(): Extension {
  return [
    // room below the last line so it can reach the middle too
    EditorView.theme({ ".cm-content": { paddingBottom: "50vh" } }),
    EditorView.updateListener.of((u) => {
      if (!u.selectionSet && !u.docChanged) return;
      const head = u.state.selection.main.head;
      // can't dispatch during an update
      queueMicrotask(() =>
        u.view.dispatch({ effects: EditorView.scrollIntoView(head, { y: "center" }) }),
      );
    }),
  ];
}
