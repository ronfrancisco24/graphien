import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { addReading, deleteReading, listReading, pinnedTakeaways, updateReading } from "./reading";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

it("adds entries once and orders by status", async () => {
  const a = await addReading({ title: "On Writing", author: "Stephen King", type: "craft" });
  const again = await addReading({ title: "on writing ", author: "stephen king", type: "craft" });
  expect(again.id).toBe(a.id);
  await addReading({
    title: "Bird by Bird",
    author: "Anne Lamott",
    type: "craft",
    status: "reading",
  });
  await addReading({ title: "An essay", type: "essay", status: "finished" });
  expect((await listReading()).map((e) => e.title)).toEqual([
    "Bird by Bird",
    "On Writing",
    "An essay",
  ]);
  await expect(addReading({ title: " ", type: "book" })).rejects.toThrow();
});

it("status changes set the dates; going back to want clears them", async () => {
  const e = await addReading({ title: "T", type: "book" });
  expect(e.startedAt).toBeNull();
  const reading = await updateReading(e.id, { status: "reading" });
  expect(reading.startedAt).not.toBeNull();
  const done = await updateReading(e.id, { status: "finished" });
  expect(done.startedAt).toBe(reading.startedAt);
  expect(done.finishedAt).not.toBeNull();
  const back = await updateReading(e.id, { status: "want" });
  expect(back).toMatchObject({ startedAt: null, finishedAt: null });
});

it("stores notes and takeaways, and lists pinned takeaways with their source", async () => {
  const e = await addReading({ title: "On Writing", author: "Stephen King", type: "craft" });
  await updateReading(e.id, {
    notes: "Great on revision",
    takeaways: [
      { id: "1", text: "Second draft = first draft minus 10%", pinned: true },
      { id: "2", text: "Read a lot", pinned: false },
    ],
  });
  expect((await listReading())[0]?.notes).toBe("Great on revision");
  expect(await pinnedTakeaways()).toEqual([
    { text: "Second draft = first draft minus 10%", source: "On Writing, Stephen King" },
  ]);
  await deleteReading(e.id);
  expect(await pinnedTakeaways()).toEqual([]);
});
