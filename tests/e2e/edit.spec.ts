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
