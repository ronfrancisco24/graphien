import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { setDb, type Db } from "../../data/db";
import { openMemoryDb } from "../../data/adapters/wasm";
import { getSetting } from "../../data/repos/settings";
import { useSetting } from "./useSetting";

let release: () => void;

beforeEach(async () => {
  const real = await openMemoryDb();
  const gate = new Promise<void>((r) => (release = r));
  // Reads run at once but their results arrive only when released: a slow load
  // that returns the value from before the user's change.
  const slow: Db = {
    ...real,
    select: async <T,>(sql: string, params?: Parameters<Db["select"]>[1]) => {
      const rows = await real.select<T>(sql, params);
      await gate;
      return rows;
    },
  };
  setDb(slow);
});

it("a change made before the stored value loads is not overwritten", async () => {
  const { result } = renderHook(() => useSetting("editor.vim"));
  act(() => result.current[1](true));
  release();

  // let the late load resolve, then check it didn't undo the change
  await act(async () => {
    await getSetting("editor.vim");
  });
  await waitFor(() => expect(result.current[0]).toBe(true));
  expect(result.current[0]).toBe(true);
});

it("a change is seen by every component using the same setting", async () => {
  release();
  const a = renderHook(() => useSetting("editor.font"));
  const b = renderHook(() => useSetting("editor.font"));
  act(() => a.result.current[1]("mono"));
  expect(b.result.current[0]).toBe("mono");
  await waitFor(async () => expect(await getSetting("editor.font")).toBe("mono"));
});
