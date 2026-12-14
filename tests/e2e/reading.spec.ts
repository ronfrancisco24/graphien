import { expect, test } from "@playwright/test";

test("reading log: add from the starter list, read, take notes, pin a takeaway", async ({
  page,
}) => {
  await page.goto("/#/reading");
  await page.getByRole("button", { name: "Want to read On Writing", exact: true }).click();
  await expect(page.getByTestId("reading-want")).toContainText("On Writing");
  await expect(
    page.getByRole("button", { name: "Want to read On Writing", exact: true }),
  ).toHaveCount(0);

  await page.getByLabel("Status of On Writing").selectOption("reading");
  const entry = page.getByTestId("reading-reading").getByRole("listitem", { name: "On Writing" });
  await entry
    .getByLabel("New takeaway from On Writing")
    .fill("Second draft = first draft minus 10%");
  await entry.getByRole("button", { name: "Add", exact: true }).click();
  await entry.getByRole("button", { name: "Pin “Second draft = first draft minus 10%”" }).click();
  await expect(entry.getByRole("button", { name: /Unpin/ })).toBeVisible();

  await page.getByLabel("Title").fill("A great essay");
  await page.getByLabel("Type").selectOption("essay");
  await page.getByRole("button", { name: "Add to reading log" }).click();
  await expect(page.getByTestId("reading-want")).toContainText("A great essay");
});
