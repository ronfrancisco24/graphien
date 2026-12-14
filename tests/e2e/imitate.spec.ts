import { expect, test } from "@playwright/test";

test("read a passage, then write in its style with it beside the editor", async ({ page }) => {
  await page.goto("/#/today");
  await page.getByText("Short story", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByLabel("Read, then write in its style").check();
  await expect(page.getByRole("button", { name: "Start writing" })).toBeDisabled();
  await page
    .getByLabel("Passage to imitate")
    .fill("The sun shone, having no alternative, on the nothing new.");
  await page.getByLabel("From (optional)").fill("Samuel Beckett, Murphy");
  await page.getByRole("button", { name: "Start writing" }).click();

  await expect(page.getByTestId("imitate-passage")).toContainText("having no alternative");
  await page.getByRole("button", { name: "Start writing" }).click();
  await expect(page.getByRole("complementary", { name: "Session notes" })).toContainText(
    "Samuel Beckett, Murphy",
  );
  await expect(page.getByLabel("Writing area")).toBeVisible();
});
