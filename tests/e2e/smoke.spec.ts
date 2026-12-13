import { expect, test } from "@playwright/test";

test("write with vim, save, and see it in the library", async ({ page }) => {
  await page.goto("/#/today");
  await page.getByLabel("Vim").check();
  await expect(page.getByTestId("vim-mode")).toHaveText("-- NORMAL --");

  const editor = page.getByLabel("Writing area");
  await editor.click();
  await page.keyboard.press("i");
  await expect(page.getByTestId("vim-mode")).toHaveText("-- INSERT --");
  await page.keyboard.type("A morning walk");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("vim-mode")).toHaveText("-- NORMAL --");
  // vim motion: jump to start of the line and delete the first word
  await page.keyboard.type("0dw");
  await expect(page.getByTestId("word-count")).toHaveText("2 words");

  await page.getByRole("button", { name: "Save piece" }).click();
  await page.getByRole("link", { name: "Library" }).click();
  await expect(page.getByTestId("piece-list")).toContainText("morning walk");
});
