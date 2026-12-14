import { describe, expect, it, vi } from "vitest";
import { EditorState } from "@codemirror/state";
import { noDeleting } from "./noDeleting";

const make = (onBlocked = () => {}) =>
  EditorState.create({ doc: "hello world", extensions: [noDeleting(onBlocked)] });

describe("noDeleting", () => {
  it("allows insertions", () => {
    const s = make();
    expect(s.update({ changes: { from: 5, insert: "," } }).state.doc.toString()).toBe(
      "hello, world",
    );
  });

  it("blocks deletions and replacements, and reports them", () => {
    const blocked = vi.fn();
    const s = make(blocked);
    expect(s.update({ changes: { from: 0, to: 5 } }).state.doc.toString()).toBe("hello world");
    expect(s.update({ changes: { from: 0, to: 5, insert: "HELLO" } }).state.doc.toString()).toBe(
      "hello world",
    );
    expect(blocked).toHaveBeenCalledTimes(2);
  });

  it("allows cursor moves", () => {
    const s = make();
    expect(s.update({ selection: { anchor: 3 } }).state.selection.main.head).toBe(3);
  });
});
