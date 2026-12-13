import type { Page } from "@playwright/test";

/** Writes and saves a piece through the normal session flow (open limit, no vim). */
export async function writePiece(page: Page, text: string, modeName = "Journal") {
  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText(modeName, { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Start writing" }).click();
  await page.getByLabel("Writing area").click();
  await page.keyboard.type(text);
  await page.getByRole("button", { name: "Finish" }).first().click();
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("heading", { name: "Saved" }).waitFor();
  await page.getByRole("button", { name: "Write another" }).click();
}
