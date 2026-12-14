import { expect, test } from "@playwright/test";

test("practice a style lesson: focus in sidebar and reflection", async ({ page }) => {
  await page.goto("/#/lessons");
  await page.getByRole("button", { name: "Practice Show, don't tell" }).click();
  await expect(page.getByLabel("Style focus (optional)")).toHaveValue("show-dont-tell");
  await page.getByText("Short story", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Start writing" }).click();
  await expect(page.getByTestId("style-focus")).toContainText("Style focus: Show, don't tell");

  await page.getByLabel("Writing area").click();
  await page.keyboard.type("Her hands shook as she opened the letter.");
  await page.getByRole("button", { name: "Finish" }).first().click();
  await page.getByLabel("Yes").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Saved" })).toBeVisible();
});
