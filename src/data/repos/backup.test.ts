import { beforeEach, describe, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { exportBackup, restoreBackup, validateBackup, BackupError } from "./backup";
import { addRevision, createPiece, listPieces, listRevisions, updatePiece } from "./pieces";
import { getSetting, setSetting } from "./settings";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

describe("backup", () => {
  it("round-trips all data into a fresh database", async () => {
    const p = await createPiece({ title: "Rain", modeId: "poetry", body: "water on glass" });
    await addRevision(p.id, "water on the glass", { note: "v2" });
    await updatePiece(p.id, { tags: ["weather"], favorite: true });
    await setSetting("editor.vim", true);

    const json = JSON.stringify(await exportBackup());

    setDb(await openMemoryDb());
    const result = await restoreBackup(validateBackup(JSON.parse(json)));

    expect(result.pieces).toBe(1);
    const [restored] = await listPieces();
    expect(restored).toMatchObject({
      title: "Rain",
      tags: ["weather"],
      favorite: true,
      wordCount: 4,
    });
    expect((await listRevisions(p.id)).map((r) => r.note)).toEqual([null, "v2"]);
    expect(await getSetting("editor.vim")).toBe(true);
    expect(await listPieces({ query: "glass" })).toHaveLength(1);
  });

  it("leaves out machine-specific settings like the mirror folder", async () => {
    await setSetting("mirror.folder", "/home/me/notes");
    await setSetting("editor.font", "mono");
    const keys = (await exportBackup()).data.settings!.map((r) => r.key);
    expect(keys).toContain("editor.font");
    expect(keys).not.toContain("mirror.folder");
  });

  it("restore replaces existing data", async () => {
    const empty = await exportBackup();
    await createPiece({ title: "Gone", modeId: "journal", body: "x" });
    await restoreBackup(empty);
    expect(await listPieces()).toHaveLength(0);
    expect(await listPieces({ query: "x" })).toHaveLength(0);
  });

  it("rejects other files, newer versions and unknown tables", async () => {
    expect(() => validateBackup({ hello: 1 })).toThrow(BackupError);
    const b = await exportBackup();
    expect(() => validateBackup({ ...b, schemaVersion: 999 })).toThrow(/newer version/);
    expect(() => validateBackup({ ...b, data: { other_table: [] } })).toThrow(BackupError);
  });

  it("rejects column names that are not in the schema (no SQL injection)", async () => {
    await createPiece({ title: "Keep me", modeId: "journal", body: "x" });
    const injected = "value) VALUES (1, 1); DELETE FROM pieces; --";
    const bad = validateBackup({
      ...(await exportBackup()),
      data: { settings: [{ key: "a", value: "1", [injected]: 1 }] },
    });
    await expect(restoreBackup(bad)).rejects.toThrow(/Unknown column/);
    expect(await listPieces()).toHaveLength(1);
  });
});
