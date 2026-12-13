import { expect, test } from "@playwright/test";
import { writePiece } from "./helpers";

test("search, tag, favorite, trash and restore", async ({ page }) => {
  await page.goto("/#/today");
  await writePiece(page, "Rain on the window");
  await writePiece(page, "Trains at the station", "Essay");

  await page.getByRole("link", { name: "Library" }).click();
  const list = page.getByTestId("piece-list");
  await expect(list.getByRole("listitem")).toHaveCount(2);

  // search
  await page.getByLabel("Search").fill("wind");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("Rain on the window");
  await page.getByLabel("Search").fill("");

  // mode filter
  await page.getByLabel("Mode").selectOption("essay");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("Trains");
  await page.getByLabel("Mode").selectOption("");

  // tag + favorite on the piece page
  await list.getByText("Rain on the window").click();
  await page.getByPlaceholder("comma, separated").fill("weather, Nature");
  await page.getByPlaceholder("comma, separated").blur();
  await page.getByLabel("Add to favorites").click();
  await expect(page.getByLabel("Remove from favorites")).toBeVisible();
  await page.getByRole("link", { name: "← Library" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);

  await page.getByLabel("Tag", { exact: true }).selectOption("nature");
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Tag", { exact: true }).selectOption("");
  await page.getByLabel("Favorites").check();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await expect(list).toContainText("#nature #weather");
  await page.getByLabel("Favorites").uncheck();

  // trash and restore
  await list.getByText("Trains at the station").click();
  await page.getByRole("button", { name: "Move to trash" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Trash" }).click();
  await list.getByText("Trains at the station").click();
  await page.getByRole("button", { name: "Restore" }).click();
  await page.getByRole("link", { name: "← Library" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(2);
});
