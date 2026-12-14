import { beforeEach, expect, it, vi } from "vitest";
import { setDb } from "../../data/db";
import { openMemoryDb } from "../../data/adapters/wasm";
import { createPiece, trashPiece, updatePiece } from "../../data/repos/pieces";

const files = new Map<string, string>();
let failWrites = false;
vi.mock("../../platform/desktop", () => ({
  desktop: {
    mirrorWrite: vi.fn(async (_folder: string, name: string, content: string) => {
      if (failWrites) throw new Error("disk full");
      files.set(name, content);
    }),
    mirrorRemove: vi.fn(async (_folder: string, name: string) => void files.delete(name)),
  },
}));

const { syncMirror } = await import("./markdownMirror");

beforeEach(async () => {
  setDb(await openMemoryDb());
  files.clear();
  failWrites = false;
});

it("mirrors pieces, follows renames and trashing", async () => {
  const piece = await createPiece({
    title: "A Walk",
    modeId: "journal",
    body: "Out by the river.",
  });
  await syncMirror("/mirror");
  const [name] = [...files.keys()];
  expect(name).toMatch(/^\d{4}-\d{2}-\d{2}-a-walk\.md$/);
  expect(files.get(name!)).toContain("Out by the river.");

  await updatePiece(piece.id, { title: "A Long Walk" });
  await syncMirror("/mirror");
  expect([...files.keys()]).toEqual([name!.replace("a-walk", "a-long-walk")]);

  await trashPiece(piece.id);
  await syncMirror("/mirror");
  expect(files.size).toBe(0);
});

it("retries pieces that failed to write", async () => {
  await createPiece({ title: "P", modeId: "journal", body: "x" });
  failWrites = true;
  await expect(syncMirror("/mirror")).rejects.toThrow("disk full");
  failWrites = false;
  await syncMirror("/mirror");
  expect(files.size).toBe(1);
});
