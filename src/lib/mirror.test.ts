import { expect, it } from "vitest";
import { planMirror } from "./mirror";

const p = (id: string, fileName: string, fingerprint = "1") => ({ id, fileName, fingerprint });

it("writes new and changed pieces only", () => {
  const first = planMirror([p("a", "a.md"), p("b", "b.md")], {});
  expect(first.write.map((w) => w.file)).toEqual(["a.md", "b.md"]);
  expect(first.remove).toEqual([]);

  const same = planMirror([p("a", "a.md"), p("b", "b.md", "2")], first.next);
  expect(same.write).toEqual([{ id: "b", file: "b.md" }]);
});

it("removes files of deleted pieces and the old file after a rename", () => {
  const { next } = planMirror([p("a", "a.md"), p("b", "b.md")], {});
  const plan = planMirror([p("a", "renamed.md", "2")], next);
  expect(plan.write).toEqual([{ id: "a", file: "renamed.md" }]);
  expect(plan.remove.sort()).toEqual(["a.md", "b.md"]);
  expect(plan.next).toEqual({ a: { file: "renamed.md", fingerprint: "2" } });
});

it("gives clashing names distinct files, keeping the existing one stable", () => {
  const { next } = planMirror([p("old-piece", "same.md")], {});
  const plan = planMirror([p("new-piece", "same.md"), p("old-piece", "same.md")], next);
  expect(plan.next["old-piece"]!.file).toBe("same.md");
  expect(plan.next["new-piece"]!.file).toBe("same-new-piec.md");
  expect(plan.write).toEqual([{ id: "new-piece", file: "same-new-piec.md" }]);
  expect(plan.remove).toEqual([]);
});
