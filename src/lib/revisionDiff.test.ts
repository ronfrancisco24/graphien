import { expect, it } from "vitest";
import { diffRevisions } from "./revisionDiff";

it("marks added and removed words and counts them", () => {
  const { parts, stats } = diffRevisions("The cat sat quietly.", "The black cat sat.");
  const added = parts
    .filter((p) => p.kind === "added")
    .map((p) => p.text.trim())
    .filter(Boolean);
  const removed = parts
    .filter((p) => p.kind === "removed")
    .map((p) => p.text.trim())
    .filter(Boolean);
  expect(added.join(" ")).toContain("black");
  expect(removed.join(" ")).toContain("quietly");
  expect(stats.added).toBeGreaterThanOrEqual(1);
  expect(stats.removed).toBeGreaterThanOrEqual(1);
  // the parts rebuild both texts
  expect(
    parts
      .filter((p) => p.kind !== "added")
      .map((p) => p.text)
      .join(""),
  ).toBe("The cat sat quietly.");
  expect(
    parts
      .filter((p) => p.kind !== "removed")
      .map((p) => p.text)
      .join(""),
  ).toBe("The black cat sat.");
});

it("identical text has no changes", () => {
  expect(diffRevisions("same text", "same text").stats).toEqual({ added: 0, removed: 0 });
});
