import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { addRevision, createPiece, deletePieceForever } from "./pieces";
import { addFeedback, deleteFeedback, listFeedback, setFeedbackStatus } from "./feedback";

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
