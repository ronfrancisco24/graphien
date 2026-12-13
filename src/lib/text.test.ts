import { expect, it } from "vitest";
import { lastParagraphs } from "./text";

it("returns the last paragraphs", () => {
  expect(lastParagraphs("one\n\ntwo\n\n\nthree\n", 2)).toBe("two\n\nthree");
  expect(lastParagraphs("")).toBe("");
});

it("trims long endings at a word boundary", () => {
  const out = lastParagraphs("word ".repeat(300).trim(), 2, 50);
  expect(out.startsWith("…word")).toBe(true);
  expect(out.length).toBeLessThanOrEqual(51);
});
