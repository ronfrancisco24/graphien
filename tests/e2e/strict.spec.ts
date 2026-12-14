import { expect, test } from "@playwright/test";

test("strict mode blocks deleting (vim operators and Backspace) and finishing early", async ({
  page,
}) => {
  await page.goto("/#/settings");
  await page.getByLabel("Vim mode").check();
  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Journal", { exact: true }).click();
  await page.getByRole("radio", { name: "Words" }).check();
  await page.locator("#words").fill("5");
  await page.getByLabel("Strict mode").check();
  await page.getByRole("button", { name: "Start writing" }).click();

  const area = page.getByLabel("Writing area");
  await area.click();
  await page.keyboard.press("i");
  await page.keyboard.type("one two three");
  await page.keyboard.press("Backspace");
  await expect(area).toHaveText("one two three");
  await expect(page.getByTestId("editor-message")).toHaveText(
    "Strict mode: no deleting. Keep going.",
  );

  await page.keyboard.press("Escape");
  for (const keys of ["x", "dd", "D", "0", "dw", "X"]) await page.keyboard.type(keys);
  await expect(area).toHaveText("one two three");
  // change operators don't delete, but still enter insert mode (typing is allowed)
  for (const keys of ["cw", "s", "C"]) {
    await page.keyboard.type(keys);
    await page.keyboard.press("Escape");
  }
  await expect(area).toHaveText("one two three");

  await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);
  const finish = page.getByRole("button", { name: "Finish" });
  await expect(finish).toBeDisabled();
  await page.keyboard.type(":wq");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("editor-message")).toHaveText(
    "Strict mode: keep writing until the target.",
  );

  await page.keyboard.type("A four five");
  await expect(finish.first()).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.keyboard.type(":wq");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("form", { name: "Reflection" })).toBeVisible();
});
