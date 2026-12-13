import { expect, it } from "vitest";
import { suggestTitle } from "./title";

it.each([
  ["# A morning walk\n\nIt was cold.", "prompt", "A morning walk"],
  ["\n\n  First line  \nsecond", "prompt", "First line"],
  ["", "Is boredom useful?", "Is boredom useful?"],
  ["", "", "Untitled"],
  ["x".repeat(100), "", "x".repeat(77) + "…"],
])("suggestTitle(%j)", (body, fallback, expected) => {
  expect(suggestTitle(body, fallback)).toBe(expected);
});
