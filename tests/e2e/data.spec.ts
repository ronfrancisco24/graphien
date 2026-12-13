import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { writePiece } from "./helpers";

test("export a backup, wipe by restoring an empty one, then restore the backup", async ({
  page,
}, testInfo) => {
  await page.goto("/#/today");
  await writePiece(page, "Worth keeping");

  // export
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByTestId("last-backup")).toHaveText("You haven't made a backup yet.");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup (JSON)" }).click();
  const file = testInfo.outputPath("backup.json");
  await (await download).saveAs(file);
  const backup = JSON.parse(await readFile(file, "utf8"));
  expect(backup.app).toBe("graphien");
  expect(backup.data.pieces).toHaveLength(1);
  await expect(page.getByTestId("last-backup")).toContainText("Last backup:");

  // restore an empty backup (wipes the library), then the real one
  page.on("dialog", (d) => d.accept());
  async function restore(content: unknown, expectedPieces: number) {
    await page.getByRole("link", { name: "Settings" }).click();
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Restore from backup…" }).click();
    await (
      await chooser
    ).setFiles({
      name: "b.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(content)),
    });
    await expect(page.getByRole("status").filter({ hasText: "Restored" })).toBeVisible();
    await page.getByRole("link", { name: "Library" }).click();
    if (expectedPieces === 0) {
      await expect(page.getByText("Nothing here yet")).toBeVisible();
    } else {
      await expect(page.getByTestId("piece-list")).toContainText("Worth keeping");
    }
  }
  await restore({ ...backup, data: {} }, 0);
  await restore(backup, 1);
});

test("export a piece as Markdown", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "Markdown me");
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByTestId("piece-list").getByText("Markdown me").click();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Markdown" }).click();
  const d = await download;
  expect(d.suggestedFilename()).toMatch(/^\d{4}-\d{2}-\d{2}-markdown-me\.md$/);
  const text = await readFile(await d.path(), "utf8");
  expect(text).toContain('title: "Markdown me"');
  expect(text).toContain("\nMarkdown me\n");
});
