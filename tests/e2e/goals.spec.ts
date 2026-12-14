import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

test("goals show progress from today's writing", async ({ page }) => {
  await page.goto("/#/goals");
  await page.getByRole("button", { name: "Add goal" }).click();
  await page.getByLabel("Target").fill("5");
  await page.getByRole("button", { name: "Save goal" }).click();

  await page.getByRole("button", { name: "Add goal" }).click();
  await page.getByLabel("Goal", { exact: true }).selectOption("variety");
  await page.getByLabel("Target").fill("2");
  await page.getByLabel("Every").selectOption("week");
  await page.getByRole("button", { name: "Save goal" }).click();

  const words = page.getByRole("listitem", { name: "Write 5 words today" });
  await expect(words.getByTestId("goal-progress")).toHaveText("0 / 5");

  await page.getByRole("link", { name: "Today" }).click();
  await writePiece(page, "one two three four five six");
  await page.getByRole("link", { name: "Goals" }).click();
  await expect(words.getByTestId("goal-progress")).toHaveText("6 / 5 ✓");
  await expect(
    page
      .getByRole("listitem", { name: "Try 2 different modes this week" })
      .getByTestId("goal-progress"),
  ).toHaveText("1 / 2");

  await expect(page.getByTestId("stats")).toContainText("Sessions1");
  await expect(page.getByTestId("mode-distribution")).toContainText("Journal");

  await page.getByRole("button", { name: "Remove goal: Write 5 words today" }).click();
  await expect(words).toHaveCount(0);
});
