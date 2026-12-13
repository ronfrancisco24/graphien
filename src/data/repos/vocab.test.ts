import { beforeEach, expect, it } from "vitest";
import { setDb, getDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { addPack, addWord, deleteWord, listWords, usageStatements, wordsDue } from "./vocab";
import { createPiece } from "./pieces";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

it("adds words once, case-insensitively", async () => {
  const a = await addWord({ word: " Luminous ", definition: "glowing" });
  const b = await addWord({ word: "luminous" });
  expect(b.id).toBe(a.id);
  expect(b.definition).toBe("glowing");
  expect(await listWords()).toHaveLength(1);
});

it("adds a pack without duplicating existing words", async () => {
  await addWord({ word: "luminous" });
  const added = await addPack("light");
  expect(added).toBe(5);
  const words = await listWords();
  expect(words).toHaveLength(6);
  expect(words.find((w) => w.word === "dappled")?.source).toEqual({ kind: "pack", ref: "light" });
});

it("usage moves words through the schedule and statuses", async () => {
  const now = new Date("2026-12-14T00:00:00Z");
  const piece = await createPiece({ title: "p", modeId: "poetry", body: "x" });
  const ids = { pieceId: piece.id, revisionId: piece.currentRevisionId! };
  const db = await getDb();

  await addWord({ word: "dappled" });
  let [w] = await listWords();
  for (let i = 0; i < 3; i++) {
    await db.batch(usageStatements([{ word: w!, natural: true }], ids, now));
    [w] = await listWords();
  }
  expect(w).toMatchObject({
    status: "confident",
    usageCount: 3,
    naturalCount: 3,
    intervalDays: 14,
  });

  await db.batch(usageStatements([{ word: w!, natural: false }], ids, now));
  [w] = await listWords();
  expect(w).toMatchObject({ intervalDays: 1, status: "confident" });
});

it("wordsDue prefers never-used and overdue words, then deleting removes them", async () => {
  const now = new Date("2026-12-14T00:00:00Z");
  const fresh = await addWord({ word: "taciturn" });
  const later = await addWord({ word: "wry" });
  const db = await getDb();
  await db.execute(`UPDATE vocab SET next_review_at = $1 WHERE id = $2`, [
    "2027-01-01T00:00:00Z",
    later.id,
  ]);

  expect((await wordsDue(5, now)).map((w) => w.word)).toEqual(["taciturn"]);
  await deleteWord(fresh.id);
  expect(await wordsDue(5, now)).toEqual([]);
});
