import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it, vi } from "vitest";
import {
  AiFeedbackError,
  buildFeedbackRequest,
  critiqueToItems,
  requestFeedback,
  SYSTEM_PROMPT,
  type AiCritique,
} from "./aiFeedback";

const critique: AiCritique = {
  strengths: ["Strong verbs."],
  improvements: [
    { text: "Cut the intro.", category: "structure" },
    { text: "Define terms.", category: "clarity" },
    { text: "Something odd.", category: "made up" },
  ],
  example: { original: "It was big.", revised: "It filled the bay.", why: "Concrete." },
};

function fakeClient(reply: Partial<Anthropic.Beta.BetaMessage> | Error) {
  const create = vi.fn(async () => {
    if (reply instanceof Error) throw reply;
    return {
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(critique) }],
      ...reply,
    };
  });
  return { client: { beta: { messages: { create } } } as unknown as Anthropic, create };
}

describe("buildFeedbackRequest", () => {
  it("includes the context that's known and the full piece", () => {
    const req = buildFeedbackRequest({
      title: "Trains",
      body: "  The train left.\n\nIt was late.  ",
      modeName: "Essay",
      audience: "Commuters",
      purpose: null,
      styleFocus: "Active voice",
    });
    expect(req.system).toBe(SYSTEM_PROMPT);
    expect(req.message).toBe(
      [
        "Form: Essay",
        "Audience: Commuters",
        "Style focus: Active voice",
        "",
        "Title: Trains",
        "",
        "<piece>",
        "The train left.\n\nIt was late.",
        "</piece>",
      ].join("\n"),
    );
  });

  it("works with no context", () => {
    expect(buildFeedbackRequest({ title: "", body: "Hi" }).message).toBe(
      "Title: Untitled\n\n<piece>\nHi\n</piece>",
    );
  });
});

describe("requestFeedback", () => {
  const req = { system: "sys", message: "msg" };

  it("sends the request as shown and parses the critique", async () => {
    const { client, create } = fakeClient({});
    const result = await requestFeedback(req, { apiKey: "k", model: "claude-opus-5-5", client });
    expect(result).toEqual(critique);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "claude-opus-5-5",
        system: "sys",
        messages: [{ role: "user", content: "msg" }],
      }),
    );
  });

  it("explains refusals, cut-off and unreadable replies", async () => {
    const opts = { apiKey: "k", model: "claude-opus-5-5" as const };
    await expect(
      requestFeedback(req, { ...opts, client: fakeClient({ stop_reason: "refusal" }).client }),
    ).rejects.toThrow("declined");
    await expect(
      requestFeedback(req, { ...opts, client: fakeClient({ stop_reason: "max_tokens" }).client }),
    ).rejects.toThrow("cut off");
    await expect(
      requestFeedback(req, {
        ...opts,
        client: fakeClient({ content: [{ type: "text", text: "nope", citations: null }] }).client,
      }),
    ).rejects.toThrow(AiFeedbackError);
  });

  it("turns API errors into readable messages", async () => {
    const err = new Anthropic.AuthenticationError(401, undefined, "bad key", new Headers());
    await expect(
      requestFeedback(req, {
        apiKey: "k",
        model: "claude-opus-5-5",
        client: fakeClient(err).client,
      }),
    ).rejects.toThrow("API key was rejected");
  });
});

describe("critiqueToItems", () => {
  it("makes one item per improvement plus the line edit, dropping unknown categories", () => {
    const items = critiqueToItems(critique);
    expect(items).toHaveLength(4);
    expect(items[0]).toEqual({ text: "Cut the intro.", category: "structure" });
    expect(items[2]?.category).toBeUndefined();
    expect(items[3]?.text).toContain('"It was big."\n→ "It filled the bay."');
  });
});
