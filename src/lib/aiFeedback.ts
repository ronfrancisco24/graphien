/**
 * AI feedback through the Claude API with the user's own key. Building the
 * request is separate from sending it, so the user can read exactly what
 * will leave the device before it goes.
 */
import Anthropic from "@anthropic-ai/sdk";

export const AI_MODELS = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5 (most thorough)" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (faster, cheaper)" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (fastest, cheapest)" },
] as const;
export type AiModel = (typeof AI_MODELS)[number]["id"];

export interface FeedbackContext {
  title: string;
  body: string;
  modeName?: string;
  prompt?: string | null;
  audience?: string | null;
  purpose?: string | null;
  styleFocus?: string;
}

export interface FeedbackRequest {
  system: string;
  message: string;
}

export const SYSTEM_PROMPT = `You are a writing coach reviewing a piece from someone's daily writing practice. They want to get better, so be honest and specific, and kind without flattery.

Judge the piece against what it was trying to do (its form, audience and purpose when given). If a style focus is given, comment on how well it was applied.

Give:
- strengths: 1 to 3 things that work, each pointing at something concrete in the text.
- improvements: exactly 3, most important first. Each one should be a single change they can make in a revision, with a category from: clarity, structure, pacing, voice, argument, grammar, word choice, other.
- example: one sentence or short passage quoted exactly from the piece, your rewrite of it, and why the rewrite is better.

Write each point in one to three plain sentences, addressed to the writer as "you".`;

export function buildFeedbackRequest(ctx: FeedbackContext): FeedbackRequest {
  const about = [
    ctx.modeName && `Form: ${ctx.modeName}`,
    ctx.prompt && `Prompt: ${ctx.prompt}`,
    ctx.audience && `Audience: ${ctx.audience}`,
    ctx.purpose && `Purpose: ${ctx.purpose}`,
    ctx.styleFocus && `Style focus: ${ctx.styleFocus}`,
  ].filter(Boolean);
  const message = [
    ...about,
    ...(about.length ? [""] : []),
    `Title: ${ctx.title || "Untitled"}`,
    "",
    "<piece>",
    ctx.body.trim(),
    "</piece>",
  ].join("\n");
  return { system: SYSTEM_PROMPT, message };
}

export interface AiCritique {
  strengths: string[];
  improvements: { text: string; category: string }[];
  example: { original: string; revised: string; why: string };
}

const CATEGORIES = [
  "clarity",
  "structure",
  "pacing",
  "voice",
  "argument",
  "grammar",
  "word choice",
  "other",
];

const SCHEMA = {
  type: "object",
  properties: {
    strengths: { type: "array", items: { type: "string" } },
    improvements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          category: { type: "string", enum: CATEGORIES },
        },
        required: ["text", "category"],
        additionalProperties: false,
      },
    },
    example: {
      type: "object",
      properties: {
        original: { type: "string" },
        revised: { type: "string" },
        why: { type: "string" },
      },
      required: ["original", "revised", "why"],
      additionalProperties: false,
    },
  },
  required: ["strengths", "improvements", "example"],
  additionalProperties: false,
};

/** A failure to show the user as is. */
export class AiFeedbackError extends Error {}

/** Sends the request and returns the parsed critique. */
export async function requestFeedback(
  req: FeedbackRequest,
  opts: { apiKey: string; model: AiModel; client?: Anthropic },
): Promise<AiCritique> {
  const client =
    opts.client ??
    // The key is the user's own and stays on their device; the desktop
    // webview is the only "browser" this runs in.
    new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true });
  let response;
  try {
    response = await client.beta.messages.create({
      model: opts.model,
      max_tokens: 16000,
      // If the model declines, let the API retry on a fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: req.system,
      messages: [{ role: "user", content: req.message }],
    });
  } catch (e) {
    throw new AiFeedbackError(describeError(e));
  }
  if (response.stop_reason === "refusal") {
    throw new AiFeedbackError("Claude declined to review this piece.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new AiFeedbackError("The response was cut off. Try again.");
  }
  const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  try {
    return JSON.parse(text) as AiCritique;
  } catch {
    throw new AiFeedbackError("The response couldn't be read. Try again.");
  }
}

function describeError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) {
    return "The API key was rejected. Check it in Settings.";
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return "This API key isn't allowed to use that model.";
  }
  if (e instanceof Anthropic.RateLimitError) {
    return "Too many requests right now. Wait a minute and try again.";
  }
  if (e instanceof Anthropic.BadRequestError) {
    return /credit balance/i.test(e.message)
      ? "Your Anthropic account is out of credits. Add some under Billing in the Claude Console."
      : `The request was refused: ${e.message}`;
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return "Couldn't reach the Claude API. Check your connection.";
  }
  if (e instanceof Anthropic.APIError) return `Claude API error ${e.status}: ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}

/**
 * One feedback item per thing to change, so each can be addressed in a
 * revision. Strengths are shown but not stored: there is nothing to address.
 */
export function critiqueToItems(c: AiCritique): { text: string; category?: string }[] {
  return [
    ...c.improvements.map((i) => ({
      text: i.text,
      category: CATEGORIES.includes(i.category) ? i.category : undefined,
    })),
    {
      text: `Line edit:\n"${c.example.original}"\n→ "${c.example.revised}"\n${c.example.why}`,
      category: "word choice",
    },
  ];
}
