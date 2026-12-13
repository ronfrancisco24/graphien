import { expect, it } from "vitest";
import { flushAll, registerFlush } from "./flush";

it("runs registered saves, survives failures, and forgets unregistered ones", async () => {
  const calls: string[] = [];
  const offA = registerFlush(async () => void calls.push("a"));
  registerFlush(async () => {
    throw new Error("disk full");
  });
  const offC = registerFlush(async () => void calls.push("c"));

  await flushAll();
  expect(calls.sort()).toEqual(["a", "c"]);

  offA();
  offC();
  calls.length = 0;
  await flushAll();
  expect(calls).toEqual([]);
});
