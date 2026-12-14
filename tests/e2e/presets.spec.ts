import { expect, test } from "@playwright/test";

test("save a session preset and apply it later", async ({ page }) => {
  await page.goto("/#/today");
  await page.getByText("Letter", { exact: true }).click();
  await page.getByRole("radio", { name: "Words" }).check();
  await page.locator("#words").fill("250");
  await page.getByLabel("Strict mode").check();
  await page.getByRole("button", { name: "Save as preset" }).click();
  await page.getByLabel("Preset name").fill("Quick letter");
  await page.getByRole("button", { name: "Save preset" }).click();

  // change everything, then apply the preset
  await page.getByText("Journal", { exact: true }).click();
  await page.getByRole("radio", { name: "Time" }).check();
  await page.getByLabel("Strict mode").uncheck();
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByRole("link", { name: "Today" }).click();
  await page
    .getByRole("group", { name: "Presets" })
    .getByRole("button", { name: "Quick letter", exact: true })
    .click();
  await expect(page.locator("#words")).toHaveValue("250");
  await expect(page.getByRole("radio", { name: "Words" })).toBeChecked();
  await expect(page.getByLabel("Strict mode")).toBeChecked();
  await expect(page.getByRole("radio", { name: /^Letter/ })).toBeChecked();

  await page.getByRole("button", { name: "Delete preset Quick letter" }).click();
  await expect(page.getByRole("group", { name: "Presets" })).toHaveCount(0);
});
