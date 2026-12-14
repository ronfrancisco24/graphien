import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

test("share a piece for feedback, then track a reader's feedback", async ({ page }, info) => {
  await page.goto("/#/today");
  await writePiece(page, "A short essay about trains");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("A short essay about trains").click();

  await page.getByRole("button", { name: "Share for feedback" }).click();
  await page.getByLabel("Questions for your reader").fill("Is the ending earned?");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save as web page" }).click();
  const file = info.outputPath("share.html");
  await (await download).saveAs(file);
  const html = readFileSync(file, "utf8");
  expect(html).toContain("<p>A short essay about trains</p>");
  expect(html).toContain("<li>Is the ending earned?</li>");

  await page.getByRole("button", { name: "Add feedback" }).click();
  await page.getByLabel("Reader's name").fill("Sam");
  await page.getByLabel("About").selectOption("pacing");
  await page.getByLabel("What was said").fill("The middle drags");
  await page.getByRole("button", { name: "Add", exact: true }).click();

  const list = page.getByTestId("feedback-list");
  await expect(list).toContainText("open");
  await expect(list).toContainText("Sam");
  await expect(list).toContainText("pacing");
  await expect(page.getByRole("heading", { name: /Feedback/ })).toContainText("(1 open)");

  await list.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByRole("heading", { name: /Feedback/ })).toContainText("(0 open)");
  await list.getByRole("button", { name: "Reopen" }).click();
  await expect(page.getByRole("heading", { name: /Feedback/ })).toContainText("(1 open)");
});

test("revising addresses open feedback, in the editor and in a timed session", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "Draft one");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("Draft one").click();
  for (const text of ["Cut the opening", "Name the city"]) {
    await page.getByRole("button", { name: "Add feedback" }).click();
    await page.getByLabel("From").selectOption("self");
    await page.getByLabel("What was said").fill(text);
    await page.getByRole("button", { name: "Add", exact: true }).click();
  }

  // the editor: tick one item and save a revision
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByTestId("open-feedback")).toContainText("Open feedback (2)");
  await page.getByLabel("Addressed: Cut the opening").check();
  await page.getByLabel("Writing area").click();
  await page.keyboard.type(" and more");
  await page.getByRole("button", { name: "Save revision" }).click();
  await expect(page.getByTestId("open-feedback")).toContainText("Open feedback (1)");
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByTestId("feedback-list")).toContainText("addressed in revision 2");

  // a timed Revise session: the item shows while writing, and is ticked in the reflection
  await page.getByRole("button", { name: "Revise (timed)" }).click();
  await expect(page.getByTestId("open-feedback")).toContainText("Name the city");
  await page.getByLabel("Writing area").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" in Lisbon");
  await page.getByRole("button", { name: "Finish" }).first().click();
  await page.getByLabel("Addressed: Name the city").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Revision saved" })).toBeVisible();

  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("Draft one").click();
  await expect(page.getByRole("heading", { name: /Feedback/ })).toContainText("(0 open)");
  await expect(page.getByTestId("feedback-list")).toContainText("addressed in revision 3");
});

test("recurring feedback shows as a thing to work on", async ({ page }) => {
  await page.goto("/#/today");
  for (const title of ["Story one", "Story two"]) {
    await writePiece(page, title);
    await page.getByRole("link", { name: "Library" }).click();
    await page.getByTestId("piece-list").getByText(title).click();
    await page.getByRole("button", { name: "Add feedback" }).click();
    await page.getByLabel("About").selectOption("pacing");
    await page.getByLabel("What was said").fill("It drags");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("link", { name: "Today" }).click();
  }
  await page.getByRole("link", { name: "Goals" }).click();
  const patterns = page.getByTestId("feedback-patterns");
  await expect(patterns).toContainText("pacing · 2 pieces · 2 open");
  await expect(patterns).toContainText("Vary sentence length");
  await patterns.getByRole("link", { name: "Story one" }).click();
  await expect(page.getByTestId("piece-body")).toHaveText("Story one");
});
