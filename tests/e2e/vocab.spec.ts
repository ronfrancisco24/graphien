import { expect, test } from "@playwright/test";

test("word bank: add a word and a pack, filter", async ({ page }) => {
  await page.goto("/#/vocabulary");
  await page.getByLabel("Word", { exact: true }).fill("Sonorous");
  await page.getByLabel("Definition").fill("deep and full in sound");
  await page.getByRole("button", { name: "Add word", exact: true }).click();
  await expect(page.getByTestId("word-list")).toContainText("sonorous");

  await page.getByRole("button", { name: "Add Words for light" }).click();
  await expect(page.getByRole("status")).toHaveText("Added 6 words from Words for light.");
  await expect(page.getByTestId("vocab-summary")).toContainText("7 words · 7 new");

  await page.getByLabel("Status").selectOption("confident");
  await expect(page.getByText("No words with this status.")).toBeVisible();
});
