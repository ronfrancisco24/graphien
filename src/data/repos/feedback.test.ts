import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { addRevision, createPiece, deletePieceForever, trashPiece } from "./pieces";
import {
  addFeedback,
  deleteFeedback,
  feedbackPatterns,
  listFeedback,
  setFeedbackStatus,
} from "./feedback";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

async function piece() {
  return createPiece({ title: "Essay", modeId: "essay", body: "draft one" });
}

it("adds feedback and lists open items first", async () => {
  const p = await piece();
  const a = await addFeedback({
    pieceId: p.id,
    revisionId: p.currentRevisionId,
    source: "person",
    author: " Sam ",
    text: "The middle drags",
    category: "pacing",
  });
  const b = await addFeedback({ pieceId: p.id, source: "self", text: "Weak ending" });
  await setFeedbackStatus(a.id, "dismissed");
  const items = await listFeedback(p.id);
  expect(items.map((i) => i.id)).toEqual([b.id, a.id]);
  expect(items[1]).toMatchObject({ author: "Sam", category: "pacing", status: "dismissed" });
  expect(await listFeedback(p.id, "open")).toHaveLength(1);
  await expect(addFeedback({ pieceId: p.id, source: "self", text: "  " })).rejects.toThrow();
});

it("a new revision can address items in the same save", async () => {
  const p = await piece();
  const item = await addFeedback({ pieceId: p.id, source: "person", text: "Cut the intro" });
  const other = await addFeedback({ pieceId: p.id, source: "person", text: "Add a source" });
  const rev = await addRevision(p.id, "draft two", { addressesFeedbackIds: [item.id] });
  const items = await listFeedback(p.id);
  expect(items.find((i) => i.id === item.id)).toMatchObject({
    status: "addressed",
    addressedInRevisionId: rev.id,
  });
  expect(items.find((i) => i.id === other.id)?.status).toBe("open");

  await setFeedbackStatus(item.id, "open");
  expect(
    (await listFeedback(p.id, "open")).find((i) => i.id === item.id)?.addressedInRevisionId,
  ).toBeNull();
});

it("feedback is removed with its piece, or on its own", async () => {
  const p = await piece();
  const item = await addFeedback({ pieceId: p.id, source: "self", text: "x" });
  await deleteFeedback(item.id);
  expect(await listFeedback(p.id)).toEqual([]);
  await addFeedback({ pieceId: p.id, source: "self", text: "y" });
  await deletePieceForever(p.id);
  expect(await listFeedback(p.id)).toEqual([]);
});

it("finds categories that recur across pieces", async () => {
  const a = await createPiece({ title: "A", modeId: "story", body: "a" });
  const b = await createPiece({ title: "B", modeId: "story", body: "b" });
  const c = await createPiece({ title: "C", modeId: "story", body: "c" });
  await addFeedback({ pieceId: a.id, source: "person", text: "slow start", category: "pacing" });
  await addFeedback({ pieceId: a.id, source: "person", text: "slow middle", category: "pacing" });
  const fixed = await addFeedback({
    pieceId: b.id,
    source: "self",
    text: "drags",
    category: "pacing",
  });
  await setFeedbackStatus(fixed.id, "addressed");
  const dismissed = await addFeedback({
    pieceId: c.id,
    source: "self",
    text: "x",
    category: "pacing",
  });
  await setFeedbackStatus(dismissed.id, "dismissed");
  await addFeedback({ pieceId: c.id, source: "self", text: "unclear", category: "clarity" });

  const patterns = await feedbackPatterns();
  expect(patterns).toHaveLength(1);
  expect(patterns[0]).toMatchObject({ category: "pacing", open: 2 });
  expect(patterns[0]!.pieces.map((p) => p.title).sort()).toEqual(["A", "B"]);

  await trashPiece(a.id);
  expect(await feedbackPatterns()).toEqual([]);
});
