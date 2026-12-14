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

test("a pinned takeaway shows beside the writing; model texts go to the reading list", async ({
  page,
}) => {
  await page.goto("/#/reading");
  await page.getByLabel("Title").fill("Wild Mind");
  await page.getByRole("button", { name: "Add to reading log" }).click();
  await page
    .getByRole("listitem", { name: "Wild Mind" })
    .getByRole("button", { name: /^Wild Mind/ })
    .click();
  await page.getByLabel("New takeaway from Wild Mind").fill("Short assignments");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Pin “Short assignments”" }).click();

  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Essay", { exact: true }).click();
  await page
    .getByTestId("model-texts")
    .getByRole("button", { name: "+ Add to reading list" })
    .click();
  await expect(page.getByTestId("model-texts")).toContainText("on your reading list");
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Start writing" }).click();
  await expect(page.getByTestId("takeaway")).toContainText("Short assignments");
  await expect(page.getByTestId("takeaway")).toContainText("Wild Mind");

  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("link", { name: "Reading" }).click();
  await expect(page.getByTestId("reading-want").getByRole("listitem")).toHaveCount(3);
});
