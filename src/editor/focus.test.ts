import { expect, it } from "vitest";
import { Text } from "@codemirror/state";
import { paragraphAt } from "./focus";

const doc = Text.of(["first para", "still first", "", "second", "", "", "third"]);

it("finds the paragraph around a line", () => {
  expect(paragraphAt(doc, 1)).toEqual([1, 2]);
  expect(paragraphAt(doc, 2)).toEqual([1, 2]);
  expect(paragraphAt(doc, 4)).toEqual([4, 4]);
  expect(paragraphAt(doc, 7)).toEqual([7, 7]);
  expect(paragraphAt(doc, 3)).toEqual([3, 3]);
});
