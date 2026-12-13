import { expect, it } from "vitest";
import type { Piece } from "../data/types";
import { pieceFileName, pieceToMarkdown, slugify } from "./markdown";

const piece: Piece = {
  id: "p1",
  title: 'On "boredom": a defense',
  modeId: "essay",
  projectId: null,
  promptText: "Is boredom useful?",
  audience: null,
  purpose: "Argue",
  favorite: true,
  tags: ["ideas", "draft"],
  currentRevisionId: "r1",
  wordCount: 3,
  revisionCount: 1,
  createdAt: "2026-12-14T09:00:00.000Z",
  updatedAt: "2026-12-14T10:00:00.000Z",
  deletedAt: null,
};

it("slugify", () => {
  expect(slugify("Café: a Morning Walk!")).toBe("cafe-a-morning-walk");
  expect(slugify("¿¿??")).toBe("untitled");
});

it("pieceToMarkdown writes front matter with escaped strings", () => {
  expect(pieceToMarkdown(piece, "\nBoredom is good.\n\n", "Essay")).toBe(
    [
      "---",
      'title: "On \\"boredom\\": a defense"',
      'mode: "Essay"',
      'prompt: "Is boredom useful?"',
      'purpose: "Argue"',
      'tags: ["ideas", "draft"]',
      "favorite: true",
      "created: 2026-12-14T09:00:00.000Z",
      "updated: 2026-12-14T10:00:00.000Z",
      "---",
      "",
      "Boredom is good.",
      "",
    ].join("\n"),
  );
});

it("pieceFileName", () => {
  expect(pieceFileName(piece)).toBe("2026-12-14-on-boredom-a-defense.md");
});
