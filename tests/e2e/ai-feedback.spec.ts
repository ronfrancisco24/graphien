import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

const critique = {
  strengths: ["The opening image is sharp."],
  improvements: [
    { text: "Cut the second paragraph.", category: "structure" },
    { text: "Name the station.", category: "clarity" },
    { text: "End on the whistle.", category: "pacing" },
  ],
  example: { original: "It was loud.", revised: "The whistle split the air.", why: "Concrete." },
};

test("AI feedback is off by default, previews the request and saves the points", async ({
  page,
}) => {
  let body: { model?: string; messages?: { content: string }[] } = {};
  let key = "";
  await page.route("https://api.anthropic.com/**", async (route) => {
    body = route.request().postDataJSON();
    const headers = await route.request().allHeaders();
    key = headers["x-api-key"] ?? headers["authorization"]?.replace(/^Bearer /, "") ?? "";
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: {
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: body.model,
        content: [{ type: "text", text: JSON.stringify(critique) }],
        stop_reason: "end_turn",
        stop_details: null,
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10 },
      },
    });
  });

  await page.goto("/#/today");
  await writePiece(page, "The train left at dawn");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("The train left at dawn").click();
  await expect(page.getByRole("button", { name: "Get AI feedback" })).toHaveCount(0);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("AI feedback").check();
  await page.getByLabel("Model").selectOption("claude-sonnet-5-5");
  await page.getByLabel("Anthropic API key").fill("sk-ant-test");
  await page.getByRole("button", { name: "Save key" }).click();
  await expect(page.getByText(/API key saved/)).toBeVisible();

  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("The train left at dawn").click();
  await page.getByRole("button", { name: "Get AI feedback" }).click();
  const preview = page.getByTestId("ai-preview");
  await expect(preview).toContainText("<piece>");
  await expect(preview).toContainText("The train left at dawn");

  // Cancelling sends nothing.
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(body.model).toBeUndefined();

  await page.getByRole("button", { name: "Get AI feedback" }).click();
  const shown = await preview.textContent();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("The opening image is sharp.")).toBeVisible();
  expect(key).toBe("sk-ant-test");
  expect(body.model).toBe("claude-sonnet-5-5");
  // What was sent is exactly what was shown.
  expect(body.messages?.[0].content).toBe(shown);

  const list = page.getByTestId("feedback-list");
  await expect(list).toContainText("Cut the second paragraph.");
  await expect(list).toContainText("The whistle split the air.");
  await expect(list).toContainText("Claude Sonnet 5.5");
  await expect(page.getByRole("heading", { name: /Feedback/ })).toContainText("(4 open)");
});
