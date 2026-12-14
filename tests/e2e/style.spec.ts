import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

test("style check while writing: panel, underlines, jump", async ({ page }) => {
  await page.goto("/#/today");
  await page.getByText("Journal", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Start writing" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.type("The letter was written slowly. It was really late.");

  await page.getByRole("button", { name: "Check style" }).click();
  const panel = page.getByTestId("style-panel");
  await expect(panel).toContainText("Likely passive (1)");
  await expect(panel).toContainText("Adverbs (1)");
  await expect(panel).toContainText("Fillers (1)");
  await expect(page.locator(".cm-issue-passive")).toHaveText("was written");

  await panel.getByRole("button", { name: "“slowly”" }).click();
  await page.keyboard.type("x");
  await expect(page.getByLabel("Writing area")).toContainText("written x.");
  await expect(panel).toContainText("The text changed since this check.");
});

test("style check from vim with :check on the edit page", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "It was just fine");
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Vim mode").check();
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("It was just fine").click();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("Escape");
  await page.keyboard.type(":check");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("style-panel")).toContainText("Fillers (1)");
});
