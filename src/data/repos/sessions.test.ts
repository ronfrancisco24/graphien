import { beforeEach, describe, expect, it } from "vitest";
import { setDb } from "../db";
import { openMemoryDb } from "../adapters/wasm";
import type { Draft } from "../types";
import { clearDraft, getDraft, saveDraft } from "./drafts";
import { finishSession, listSessions } from "./sessions";
import { getPiece, listRevisions } from "./pieces";

function draft(over: Partial<Draft> = {}): Draft {
  return {
    setup: {
      kind: "new",
      modeId: "essay",
      promptText: "Is boredom useful?",
      audience: "General readers",
      purpose: "Argue",
      constraint: { type: "time", minutes: 10 },
      strict: false,
    },
    body: "Boredom is useful because it makes room for thought.",
    startWords: 0,
    startedAt: "2026-12-14T09:00:00.000Z",
    activeSeconds: 660,
    updatedAt: "2026-12-14T09:11:00.000Z",
    ...over,
  };
}

beforeEach(async () => {
  setDb(await openMemoryDb());
});

describe("drafts", () => {
  it("round-trips and clears", async () => {
    expect(await getDraft()).toBeNull();
    await saveDraft(draft());
    await saveDraft(draft({ body: "changed" }));
    expect((await getDraft())?.body).toBe("changed");
    await clearDraft();
    expect(await getDraft()).toBeNull();
  });
});

describe("finishSession", () => {
  it("new: creates piece, revision 1, session, and clears the draft", async () => {
    await saveDraft(draft());
    const r = await finishSession(draft(), {
      title: "On boredom",
      reflection: { checklist: { "Thesis is clear": true }, metPurpose: 4 },
    });

    const piece = await getPiece(r.pieceId);
    expect(piece).toMatchObject({
      title: "On boredom",
      modeId: "essay",
      audience: "General readers",
    });
    const revs = await listRevisions(r.pieceId);
    expect(revs).toHaveLength(1);
    expect(revs[0]?.sessionId).toBe(r.sessionId);

    const [session] = await listSessions();
    expect(session).toMatchObject({
      pieceId: r.pieceId,
      modeId: "essay",
      wordsWritten: 9,
      overtimeSeconds: 60,
      reflection: { metPurpose: 4 },
    });
    expect(await getDraft()).toBeNull();
  });

  it("revise: adds a revision and counts only new words", async () => {
    const first = await finishSession(draft(), {
      title: "On boredom",
      reflection: { checklist: {} },
    });
    const revised = draft({
      setup: { ...draft().setup, kind: "revise", pieceId: first.pieceId },
      body: draft().body + " Also it is restful.",
      startWords: 9,
    });
    const second = await finishSession(revised, { title: "", reflection: { checklist: {} } });

    expect(second.pieceId).toBe(first.pieceId);
    const revs = await listRevisions(first.pieceId);
    expect(revs.map((r) => r.number)).toEqual([1, 2]);
    expect((await getPiece(first.pieceId))?.currentRevisionId).toBe(second.revisionId);
    expect((await listSessions())[0]?.wordsWritten).toBe(4);
  });
});

describe("edit drafts", () => {
  it("are kept per piece alongside the session draft, and cleared by addRevision", async () => {
    const { createPiece, addRevision } = await import("./pieces");
    const { saveEditDraft, getEditDraft } = await import("./drafts");
    const a = await createPiece({ title: "A", modeId: "essay", body: "one" });
    const b = await createPiece({ title: "B", modeId: "essay", body: "two" });

    await saveDraft(draft());
    const base = { baseRevisionId: a.currentRevisionId!, updatedAt: "2026-12-14T10:00:00Z" };
    await saveEditDraft({ ...base, pieceId: a.id, body: "one, edited" });
    await saveEditDraft({ ...base, pieceId: b.id, body: "two, edited" });

    expect((await getEditDraft(a.id))?.body).toBe("one, edited");
    await addRevision(a.id, "one, edited");
    expect(await getEditDraft(a.id)).toBeNull();
    expect((await getEditDraft(b.id))?.body).toBe("two, edited");
    expect(await getDraft()).not.toBeNull();
  });
});

describe("finishSession with vocabulary", () => {
  it("records usage and reschedules target words in the same save", async () => {
    const { addWord, listWords } = await import("./vocab");
    const w = await addWord({ word: "luminous" });
    const d = draft({ body: "A luminous evening." });
    d.setup.vocabWordIds = [w.id];
    await finishSession(d, {
      title: "Evening",
      reflection: { checklist: {} },
      vocab: [{ word: w, natural: true }],
      now: new Date("2026-12-14T00:00:00Z"),
    });
    const [after] = await listWords();
    expect(after).toMatchObject({ usageCount: 1, status: "practicing", intervalDays: 3 });
  });
});

describe("finishSession for a revise session", () => {
  it("marks the chosen feedback items addressed by the new revision", async () => {
    const { createPiece } = await import("./pieces");
    const { addFeedback, listFeedback } = await import("./feedback");
    const piece = await createPiece({ title: "P", modeId: "essay", body: "one" });
    const item = await addFeedback({ pieceId: piece.id, source: "self", text: "tighten" });
    const d = draft({ body: "one, tighter" });
    d.setup = { ...d.setup, kind: "revise", pieceId: piece.id };
    const result = await finishSession(d, {
      title: "P",
      reflection: { checklist: {} },
      addressesFeedbackIds: [item.id],
    });
    expect((await listFeedback(piece.id))[0]).toMatchObject({
      status: "addressed",
      addressedInRevisionId: result.revisionId,
    });
  });
});
