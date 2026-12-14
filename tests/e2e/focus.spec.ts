import { expect, test } from "@playwright/test";

test("focus mode dims other paragraphs; :focus toggles it in vim", async ({ page }) => {
  await page.goto("/#/settings");
  await page.getByLabel("Vim mode").check();
  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Journal", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Start writing" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("i");
  await page.keyboard.type("First paragraph.");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Second paragraph.");
  await expect(page.locator(".cm-dimmed")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await page.keyboard.type(":focus");
  await page.keyboard.press("Enter");
  await expect(page.locator(".cm-line.cm-dimmed")).toHaveCount(2); // first paragraph + blank line
  await expect(page.locator(".cm-line.cm-dimmed").first()).toHaveText("First paragraph.");

  await page.keyboard.type("gg");
  await expect(page.locator(".cm-line.cm-dimmed").last()).toHaveText("Second paragraph.");

  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByLabel("Focus mode")).toBeChecked();
});
