import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

test("edit a piece: new revision, old one kept, unsaved edits restorable", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "The first draft");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("The first draft").click();

  // edit and save a revision with a note
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("End");
  await page.keyboard.type(", improved");
  await page.getByLabel("Revision note").fill("tightened");
  await page.getByRole("button", { name: "Save revision" }).click();
  await expect(page.getByText("editing revision 2")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await expect(page.getByTestId("piece-body")).toHaveText("The first draft, improved");
  await page.getByLabel("Revision").selectOption({ index: 1 });
  await expect(page.getByTestId("piece-body")).toHaveText("The first draft");
  await expect(page.getByText("You're reading revision 1")).toBeVisible();

  // leave with unsaved edits, then come back and restore them
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" again");
  await page.waitForTimeout(1200); // autosave
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("The first draft").click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { name: "Restore unsaved edits?" })).toBeVisible();
  await page.getByRole("button", { name: "Restore edits" }).click();
  await expect(page.getByLabel("Writing area")).toContainText("improved again");
});

test("a timed Revise session saves a new revision", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "Rough start");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("Rough start").click();
  await page.getByRole("button", { name: "Revise (timed)" }).click();

  await expect(page.getByText("Revise “Rough start”").first()).toBeVisible();
  await expect(page.getByLabel("Writing area")).toContainText("Rough start");
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" made better");
  await page.getByRole("button", { name: "Finish" }).first().click();
  await expect(page.getByLabel("Title")).toHaveCount(0);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Revision saved" })).toBeVisible();
  await expect(page.getByText("2 words added in this revision.")).toBeVisible();

  await page.getByRole("link", { name: "Open piece" }).click();
  await expect(page.getByTestId("piece-body")).toHaveText("Rough start made better");
  await expect(page.getByLabel("Revision")).toBeVisible();
});

test("compare two revisions shows a word diff", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "The cat sat quietly");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("The cat sat quietly").click();
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("The black cat sat");
  await page.getByRole("button", { name: "Save revision" }).click();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Compare revisions" }).click();
  await expect(page.getByTestId("diff").locator("ins")).toContainText(["black"]);
  await expect(page.getByTestId("diff").locator("del")).toContainText(["quietly"]);
  await expect(page.getByTestId("diff-stats")).toHaveText("+1 / −1 words");
});
