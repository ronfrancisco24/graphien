import { expect, test, type Page } from "@playwright/test";

async function enableVim(page: Page) {
  await page.goto("/#/settings");
  await page.getByLabel("Vim mode").check();
}

async function startSession(page: Page) {
  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Essay", { exact: true }).click();
  await page.getByLabel("Words").check();
  await page.getByLabel("Words", { exact: true }).last().fill("3");
  await page.getByRole("button", { name: "Start writing" }).click();
}

test("daily loop: set up, write with vim, :wq, reflect, save, find in library", async ({
  page,
}) => {
  await enableVim(page);
  await startSession(page);

  const mode = page.getByTestId("vim-mode");
  await expect(mode).toHaveText("-- NORMAL --");
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("i");
  await expect(mode).toHaveText("-- INSERT --");
  await page.keyboard.type("A cold morning walk");
  await page.keyboard.press("Escape");
  // vim motion: start of line, delete first word
  await page.keyboard.type("0dw");
  await expect(page.getByTestId("word-count")).toHaveText("3 words");
  await expect(page.getByText("Target reached")).toBeVisible();

  await page.keyboard.type(":wq");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Look back" })).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("cold morning walk");
  await page.getByLabel("The thesis is stated clearly near the start").check();
  await page.getByRole("button", { name: "Save" }).click();

  await expect(page.getByRole("heading", { name: "Saved" })).toBeVisible();
  await page.getByRole("link", { name: "Library" }).click();
  await expect(page.getByTestId("piece-list")).toContainText("cold morning walk");
});

test("leaving keeps the draft and offers to resume", async ({ page }) => {
  await page.goto("/#/today");
  await startSession(page);
  await page.getByLabel("Writing area").click();
  await page.keyboard.type("Half a thought");
  await page.getByRole("button", { name: "Leave" }).click();

  await expect(page.getByRole("heading", { name: "Resume session?" })).toBeVisible();
  await expect(page.getByText("3 words so far")).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByLabel("Writing area")).toContainText("Half a thought");
});

test("finishing a session starts the streak", async ({ page }) => {
  await page.goto("/#/today");
  await expect(page.getByTestId("streak")).toContainText("0");
  const { writePiece } = await import("./helpers");
  await writePiece(page, "Today counts");
  await expect(page.getByTestId("streak")).toContainText("1 day streak");
  await expect(page.getByTestId("streak-summary")).toContainText("2 words today");
});

test("rewrite challenge shows the original piece while writing", async ({ page }) => {
  await page.goto("/#/today");
  const { writePiece } = await import("./helpers");
  await writePiece(page, "The original text");

  await page.getByText("Rewrite challenge", { exact: true }).click();
  await expect(page.getByTestId("model-texts")).toContainText("Exercises in Style");
  await expect(page.getByRole("button", { name: "Start writing" })).toBeDisabled();
  await page.getByLabel("Piece to rewrite").selectOption({ label: "The original text" });
  await page.getByRole("button", { name: "Start writing" }).click();
  await expect(page.getByTestId("source-text")).toHaveText("The original text");
});
