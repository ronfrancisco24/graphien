import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { addGoal, deleteGoal, listGoals, loadGoalInputs } from "./goals";
import { addRevision, createPiece } from "./pieces";
import { createProject } from "./projects";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

it("adds, lists and deletes goals, and validates them", async () => {
  const g = await addGoal({
    type: "words",
    period: "day",
    target: 500,
    projectId: null,
    deadline: null,
  });
  expect(await listGoals()).toEqual([g]);
  await expect(
    addGoal({ type: "words", period: "day", target: 0, projectId: null, deadline: null }),
  ).rejects.toThrow();
  await expect(
    addGoal({ type: "project", period: "deadline", target: 9, projectId: null, deadline: null }),
  ).rejects.toThrow();
  await deleteGoal(g.id);
  expect(await listGoals()).toEqual([]);
});

it("loads revisions after the first, and project words", async () => {
  const project = await createProject({ title: "Book" });
  const piece = await createPiece({
    title: "P",
    modeId: "chapter",
    body: "one two three",
    projectId: project.id,
  });
  await addRevision(piece.id, "one two three four");
  const inputs = await loadGoalInputs();
  expect(inputs.revisions).toHaveLength(1);
  expect(inputs.revisions[0]?.pieceId).toBe(piece.id);
  expect(inputs.projects.get(project.id)).toMatchObject({ title: "Book", words: 4 });
});
