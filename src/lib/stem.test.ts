import { describe, expect, it } from "vitest";
import { findUsages, stem } from "./stem";

describe("stem", () => {
  it.each([
    ["illuminate", ["illuminated", "illuminates", "illuminating"]],
    ["shimmer", ["shimmering", "shimmered", "shimmers"]],
    ["glean", ["gleaned", "gleans", "gleaning"]],
    ["scrutinize", ["scrutinized", "scrutinizing", "scrutinizes"]],
    ["trudge", ["trudged", "trudging", "trudges"]],
    ["falter", ["faltered", "faltering"]],
    ["study", ["studies", "studied"]],
    ["stop", ["stopped", "stopping"]],
  ])("%s matches its inflections", (base, forms) => {
    for (const f of forms) expect(stem(f)).toBe(stem(base));
  });

  it("keeps different words apart", () => {
    expect(stem("wan")).not.toBe(stem("want"));
    expect(stem("wry")).not.toBe(stem("dry"));
  });
});

it("findUsages returns positions per target", () => {
  const text = "The light shimmered. Shimmering again, we ambled home.";
  const found = findUsages(text, ["shimmer", "amble", "luminous"]);
  expect(found.get("shimmer")!.map((r) => text.slice(r.from, r.to))).toEqual([
    "shimmered",
    "Shimmering",
  ]);
  expect(found.get("amble")!.map((r) => text.slice(r.from, r.to))).toEqual(["ambled"]);
  expect(found.get("luminous")).toEqual([]);
});
