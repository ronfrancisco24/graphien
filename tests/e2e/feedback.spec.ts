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
