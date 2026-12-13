import { beforeEach, describe, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import {
  addRevision,
  createPiece,
  getPiece,
  listPieces,
  listRevisions,
  listTags,
  purgeTrash,
  restorePiece,
  toFtsQuery,
  trashPiece,
  updatePiece,
} from "./pieces";

describe("pieces repo", () => {
  beforeEach(async () => {
    setDb(await openMemoryDb());
  });

  it("creates a piece with revision 1", async () => {
    const piece = await createPiece({
      title: "On boredom",
      modeId: "essay",
      body: "Boredom is a signal, not a failure.",
    });

    expect(piece.currentRevisionId).not.toBeNull();
    const revisions = await listRevisions(piece.id);
    expect(revisions).toHaveLength(1);
    expect(revisions[0]?.number).toBe(1);
    expect(revisions[0]?.wordCount).toBe(7);
    expect(await listPieces()).toHaveLength(1);
  });

  it("finds pieces by full-text search", async () => {
    await createPiece({ title: "Rain", modeId: "poetry", body: "Water on the window glass." });
    await createPiece({ title: "Trains", modeId: "journal", body: "The station was loud." });

    expect((await listPieces({ query: "window" })).map((p) => p.title)).toEqual(["Rain"]);
    expect((await listPieces({ query: "stat" })).map((p) => p.title)).toEqual(["Trains"]);
    // stray quotes and brackets must not break the FTS syntax
    expect((await listPieces({ query: 'wind"ow (' })).map((p) => p.title)).toEqual(["Rain"]);
  });

  it("adds revisions without changing old ones, and search follows the current text", async () => {
    const piece = await createPiece({ title: "Draft", modeId: "essay", body: "first version" });
    const rev2 = await addRevision(piece.id, "second version with more words", {
      note: "expanded",
    });

    expect(rev2.number).toBe(2);
    const revs = await listRevisions(piece.id);
    expect(revs.map((r) => r.body)).toEqual(["first version", "second version with more words"]);
    const updated = await getPiece(piece.id);
    expect(updated?.currentRevisionId).toBe(rev2.id);
    expect(updated?.wordCount).toBe(5);
    expect(await listPieces({ query: "first" })).toHaveLength(0);
    expect(await listPieces({ query: "second" })).toHaveLength(1);
  });

  it("updates title, favorite and tags, and filters by them", async () => {
    const a = await createPiece({ title: "A", modeId: "essay", body: "alpha" });
    await createPiece({ title: "B", modeId: "story", body: "beta" });
    const updated = await updatePiece(a.id, {
      title: "Alpha",
      favorite: true,
      tags: [" Nature ", "nature", "draft"],
    });

    expect(updated).toMatchObject({ title: "Alpha", favorite: true, tags: ["draft", "nature"] });
    expect(await listTags()).toEqual(["draft", "nature"]);
    expect((await listPieces({ tag: "nature" })).map((p) => p.title)).toEqual(["Alpha"]);
    expect((await listPieces({ favorite: true })).map((p) => p.title)).toEqual(["Alpha"]);
    expect((await listPieces({ modeId: "story" })).map((p) => p.title)).toEqual(["B"]);
    expect(await listPieces({ query: "alpha" })).toHaveLength(1);
  });

  it("trash: hides, restores, and purges after 30 days", async () => {
    const p = await createPiece({ title: "Old", modeId: "journal", body: "text" });
    await trashPiece(p.id);
    expect(await listPieces()).toHaveLength(0);
    expect(await listPieces({ trashed: true })).toHaveLength(1);

    await restorePiece(p.id);
    expect(await listPieces()).toHaveLength(1);

    await trashPiece(p.id);
    await purgeTrash(new Date(Date.now() + 29 * 86_400_000));
    expect(await listPieces({ trashed: true })).toHaveLength(1);
    await purgeTrash(new Date(Date.now() + 31 * 86_400_000));
    expect(await listPieces({ trashed: true })).toHaveLength(0);
    expect(await listRevisions(p.id)).toHaveLength(0);
  });
});

describe("db.batch", () => {
  it("writes nothing when a statement fails", async () => {
    const db = await openMemoryDb();
    setDb(db);
    await expect(
      db.batch([
        {
          sql: `INSERT INTO pieces (id, title, mode_id, created_at, updated_at) VALUES ($1, $2, $3, $4, $5)`,
          params: ["p1", "Title", "essay", "2026-01-01", "2026-01-01"],
        },
        { sql: `INSERT INTO pieces (id) VALUES ($1)`, params: ["p2"] }, // NOT NULL violation
      ]),
    ).rejects.toThrow();
    expect(await listPieces()).toHaveLength(0);
  });
});

it("toFtsQuery quotes each word as a prefix term", () => {
  expect(toFtsQuery('  rain "wind" ')).toBe('"rain"* "wind"*');
});
