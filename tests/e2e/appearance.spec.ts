import { expect, test } from "@playwright/test";

test("theme and editor typography settings apply", async ({ page }) => {
  await page.goto("/#/settings");
  const html = page.locator("html");

  await page.getByLabel("Theme").selectOption("dark");
  await expect(html).toHaveClass(/\bdark\b/);
  await page.getByLabel("Theme").selectOption("sepia");
  await expect(html).toHaveClass(/\bsepia\b/);
  await expect(html).not.toHaveClass(/\bdark\b/);
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(246, 239, 223)");

  await page.getByLabel("Editor font").selectOption("mono");
  await page.getByLabel("Line width").selectOption("wide");
  await expect(html).toHaveAttribute("style", /--editor-font: ui-monospace/);
  await expect(html).toHaveAttribute("style", /--editor-width: 56rem/);
});
