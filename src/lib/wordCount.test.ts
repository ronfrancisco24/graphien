import { describe, expect, it } from "vitest";
import { countWords } from "./wordCount";

describe("countWords", () => {
  it.each([
    ["", 0],
    ["   \n\t ", 0],
    ["one", 1],
    ["two words", 2],
    ["don't stop", 2],
    ["a well-known fact", 3],
    ["# Heading\n\n- item *one*", 3],
    ["Café naïve résumé", 3],
    ["It costs 42 dollars.", 4],
    ["em—dash", 2],
  ])("%j → %i", (text, expected) => {
    expect(countWords(text)).toBe(expected);
  });
});
