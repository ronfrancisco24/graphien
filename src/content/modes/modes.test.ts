import { describe, expect, it } from "vitest";
import { MODES, getMode, pickPrompt } from ".";

describe("practice modes", () => {
  it("have unique ids, prompts and a review checklist", () => {
    const ids = MODES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    const promptIds = MODES.flatMap((m) => m.prompts.map((p) => p.id));
    expect(new Set(promptIds).size).toBe(promptIds.length);
    for (const m of MODES) {
      expect(m.prompts.length).toBeGreaterThan(1);
      expect(m.reviewChecklist.length).toBeGreaterThan(0);
    }
  });

  it("includes all twelve modes from the plan", () => {
    expect(MODES).toHaveLength(12);
  });

  it("reroll never repeats the current prompt", () => {
    const essay = getMode("essay")!;
    for (let i = 0; i < 50; i++) {
      expect(pickPrompt(essay, "e1").id).not.toBe("e1");
    }
  });
});
