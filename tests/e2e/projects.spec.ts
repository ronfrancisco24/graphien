import { expect, test } from "@playwright/test";

test("a book project: chapters in order with continuity", async ({ page }) => {
  await page.goto("/#/library");
  await page.getByRole("link", { name: "Projects" }).click();
  await page.getByLabel("Title").fill("My Novel");
  await page.getByLabel("Target words (optional)").fill("1000");
  await page.getByRole("button", { name: "Create project" }).click();

  for (const [i, text] of ["Chapter one ends at the station.", "Chapter two begins."].entries()) {
    await page
      .getByRole("button", { name: i === 0 ? "Write the first piece" : "Write the next piece" })
      .click();
    await expect(page.getByLabel("Project")).toHaveValue(/.+/);
    await page.getByLabel("Open").check();
    await page.getByRole("button", { name: "Start writing" }).click();
    if (i === 1) {
      await expect(page.getByTestId("previous-ending")).toHaveText(
        "Chapter one ends at the station.",
      );
    }
    await page.getByLabel("Writing area").click();
    await page.keyboard.type(text);
    await page.getByRole("button", { name: "Finish" }).first().click();
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("link", { name: "Library" }).click();
    await page.getByRole("link", { name: "Projects" }).click();
    await page.getByRole("link", { name: "My Novel" }).click();
  }

  const list = page.getByTestId("project-pieces").getByRole("listitem");
  await expect(list).toHaveCount(2);
  await expect(list.first()).toContainText("Chapter one");
  await expect(page.getByTestId("project-words")).toHaveText("9 words of 1,000");

  await page.getByRole("button", { name: "Move Chapter two begins. down" }).isDisabled();
  await page.getByRole("button", { name: /Move Chapter two.* up/ }).click();
  await expect(list.first()).toContainText("Chapter two");
});
