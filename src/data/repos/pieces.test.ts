import { beforeEach, describe, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { createPiece, listPieces, listRevisions, searchPieces } from "./pieces";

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

    const hits = await searchPieces("window");
    expect(hits.map((p) => p.title)).toEqual(["Rain"]);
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
