import { beforeEach, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import { getSetting, setSetting } from "./settings";

beforeEach(async () => {
  setDb(await openMemoryDb());
});

it("returns the default until a value is saved", async () => {
  expect(await getSetting("editor.vim")).toBe(false);
  await setSetting("editor.vim", true);
  expect(await getSetting("editor.vim")).toBe(true);
  await setSetting("editor.vim", false);
  expect(await getSetting("editor.vim")).toBe(false);
});
