import { describe, expect, it } from "vitest";
import { checkStyle, countSyllables, splitSentences } from "./styleCheck";

const kinds = (text: string, kind: string) =>
  checkStyle(text)
    .issues.filter((i) => i.kind === kind)
    .map((i) => text.slice(i.from, i.to));

describe("checkStyle", () => {
  it("finds likely passive voice", () => {
    expect(kinds("The ball was thrown by the boy. Mistakes were quickly made.", "passive")).toEqual(
      ["was thrown", "were quickly made"],
    );
    expect(kinds("She was happy. He is running.", "passive")).toEqual([]);
  });

  it("finds adverbs but not -ly nouns and adjectives", () => {
    expect(kinds("She quickly left her family early and walked slowly.", "adverb")).toEqual([
      "quickly",
      "slowly",
    ]);
  });

  it("finds fillers and nearby repetition", () => {
    expect(kinds("It was really just fine.", "filler")).toEqual(["really", "just"]);
    expect(kinds("It was really fine.", "adverb")).toEqual([]);
    expect(kinds("The garden was green. The garden grew.", "repetition")).toEqual(["garden"]);
  });

  it("flags long sentences", () => {
    const long = `${"word ".repeat(40).trim()}.`;
    expect(kinds(`Short one. ${long}`, "long-sentence")).toEqual([long]);
  });

  it("reports readability for longer text only", () => {
    expect(checkStyle("Too short.").grade).toBeNull();
    const simple = "The cat sat on the mat. The dog ran to the park. ".repeat(4);
    const dense =
      "Institutional considerations necessitate comprehensive reevaluation of organizational methodologies, particularly regarding interdepartmental communication infrastructure. ".repeat(
        3,
      );
    expect(checkStyle(simple).grade!).toBeLessThan(checkStyle(dense).grade!);
  });
});

it("counts syllables roughly", () => {
  expect(countSyllables("cat")).toBe(1);
  expect(countSyllables("garden")).toBe(2);
  expect(countSyllables("wonderful")).toBe(3);
  expect(countSyllables("communication")).toBeGreaterThanOrEqual(4);
});

it("splits sentences and skips blank ones", () => {
  const t = "One. Two!\n\nThree?";
  expect(splitSentences(t).map((s) => t.slice(s.from, s.to))).toEqual(["One.", "Two!", "Three?"]);
});
