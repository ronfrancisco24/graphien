import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { createPiece, listPieces } from "./pieces";
import {
  assignPieceToProject,
  createProject,
  getProject,
  listProjects,
  orderPieces,
  updateProject,
} from "./projects";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

it("new pieces in a project are appended in order and counted", async () => {
  const book = await createProject({ title: "The Novel", modeId: "chapter", targetWords: 50000 });
  const c1 = await createPiece({
    title: "One",
    modeId: "chapter",
    body: "a b c",
    projectId: book.id,
  });
  const c2 = await createPiece({
    title: "Two",
    modeId: "chapter",
    body: "d e",
    projectId: book.id,
  });
  await createPiece({ title: "Elsewhere", modeId: "journal", body: "x" });

  const p = (await getProject(book.id))!;
  expect(p.pieceOrder).toEqual([c1.id, c2.id]);
  expect(p).toMatchObject({ words: 5, pieceCount: 2, targetWords: 50000 });
  expect((await listPieces({ projectId: book.id })).map((x) => x.title).sort()).toEqual([
    "One",
    "Two",
  ]);
});

it("moving a piece between projects keeps the orders right", async () => {
  const a = await createProject({ title: "A" });
  const b = await createProject({ title: "B" });
  const piece = await createPiece({ title: "P", modeId: "chapter", body: "x", projectId: a.id });

  await assignPieceToProject(piece.id, b.id);
  expect((await getProject(a.id))!.pieceOrder).toEqual([]);
  expect((await getProject(b.id))!.pieceOrder).toEqual([piece.id]);

  await assignPieceToProject(piece.id, null);
  expect((await getProject(b.id))!.pieceOrder).toEqual([]);
  expect((await listPieces())[0]?.projectId).toBeNull();
});

it("reorders, updates status and hides done projects by default", async () => {
  const proj = await createProject({ title: "Series" });
  const x = await createPiece({ title: "X", modeId: "essay", body: "x", projectId: proj.id });
  const y = await createPiece({ title: "Y", modeId: "essay", body: "y", projectId: proj.id });
  const updated = await updateProject(proj.id, { pieceOrder: [y.id, x.id], status: "done" });
  expect(
    orderPieces(updated, await listPieces({ projectId: proj.id })).map((p) => p.title),
  ).toEqual(["Y", "X"]);
  expect(await listProjects()).toHaveLength(0);
  expect(await listProjects({ includeDone: true })).toHaveLength(1);
});

it("deleting a piece for good removes it from its project", async () => {
  const { deletePieceForever } = await import("./pieces");
  const proj = await createProject({ title: "P" });
  const a = await createPiece({ title: "A", modeId: "essay", body: "a", projectId: proj.id });
  const b = await createPiece({ title: "B", modeId: "essay", body: "b", projectId: proj.id });
  await deletePieceForever(a.id);
  expect((await getProject(proj.id))!.pieceOrder).toEqual([b.id]);
});
