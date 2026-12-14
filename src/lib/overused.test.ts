import { expect, it } from "vitest";
import { findOverused } from "./overused";

it("flags crutch words used often and in several pieces", () => {
  const filler = "the cat sat on the mat ".repeat(30); // 180 plain words
  const texts = [
    `It was very cold and very dark. I just left. ${filler}`,
    `A very long day. Really. ${filler}`,
    `Nothing to see. ${filler}`,
  ];
  const found = findOverused(texts);
  expect(found.map((w) => w.word)).toEqual(["very"]); // just and really are in one piece only
  expect(found[0]).toMatchObject({ count: 3, pieces: 2 });
  expect(found[0]!.per1000).toBeGreaterThan(5);
  expect(found[0]!.suggestion).toContain("stronger word");
});

it("is empty for no writing or rare use", () => {
  expect(findOverused([])).toEqual([]);
  const long = "word ".repeat(2000);
  expect(findOverused([`very ${long}`, `very ${long}`])).toEqual([]);
});
