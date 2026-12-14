import { expect, test } from "@playwright/test";

test("word bank: add a word and a pack, filter", async ({ page }) => {
  await page.goto("/#/vocabulary");
  await page.getByLabel("Word", { exact: true }).fill("Sonorous");
  await page.getByLabel("Definition").fill("deep and full in sound");
  await page.getByRole("button", { name: "Add word", exact: true }).click();
  await expect(page.getByTestId("word-list")).toContainText("sonorous");

  await page.getByRole("button", { name: "Add Words for light" }).click();
  await expect(page.getByRole("status")).toHaveText("Added 6 words from Words for light.");
  await expect(page.getByTestId("vocab-summary")).toContainText("7 words · 7 new");

  await page.getByLabel("Status").selectOption("confident");
  await expect(page.getByText("No words with this status.")).toBeVisible();
});

test("practice a word in a session: highlight, tick, rate, progress", async ({ page }) => {
  await page.goto("/#/vocabulary");
  await page.getByLabel("Word", { exact: true }).fill("shimmer");
  await page.getByRole("button", { name: "Add word", exact: true }).click();

  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Journal", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Pick words due" }).click();
  await expect(page.getByRole("button", { name: "Remove shimmer" })).toBeVisible();
  await page.getByRole("button", { name: "Start writing" }).click();

  const targets = page.getByTestId("vocab-targets");
  await expect(targets).toContainText("Vocabulary (0/1)");
  await page.getByLabel("Writing area").click();
  await page.keyboard.type("The lake shimmered at dusk.");
  await expect(targets).toContainText("Vocabulary (1/1)");
  await expect(page.locator(".cm-vocab-hit")).toHaveText("shimmered");

  await page.getByRole("button", { name: "Finish" }).first().click();
  await expect(page.getByLabel("felt natural")).toBeChecked();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Saved" })).toBeVisible();

  await page.getByRole("link", { name: "Vocabulary" }).click();
  await expect(page.getByTestId("word-list")).toContainText("practicing");
  await expect(page.getByTestId("word-list")).toContainText("used 1 time");
});

test("words you lean on across the library", async ({ page }) => {
  const { writePiece } = await import("./helpers");
  await page.goto("/#/today");
  await writePiece(page, "It was very late and very quiet");
  await writePiece(page, "A very strange morning");
  await page.getByRole("link", { name: "Vocabulary" }).click();
  await expect(page.getByTestId("overused-words")).toContainText("very 3× in 2 pieces");
});

test("vocabulary warm-up before the session", async ({ page }) => {
  await page.goto("/#/vocabulary");
  await page.getByLabel("Word", { exact: true }).fill("wry");
  await page.getByRole("button", { name: "Add word", exact: true }).click();
  await page.getByRole("link", { name: "Today" }).click();
  await page.getByText("Journal", { exact: true }).click();
  await page.getByLabel("Open").check();
  await page.getByRole("button", { name: "Pick words due" }).click();
  await page.getByLabel("Warm up first").check();
  await page.getByRole("button", { name: "Start writing" }).click();

  await expect(page.getByRole("heading", { name: "Warm up" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip to the session" })).toBeVisible();
  await page.getByLabel(/^wry/).fill("She gave a wry smile.");
  await page.getByRole("button", { name: "Start the session" }).click();
  await expect(page.getByTestId("vocab-targets")).toContainText("wry");
});

test("dictionary lookup is off by default and fills the form when on", async ({ page }) => {
  let requests = 0;
  await page.route("https://api.dictionaryapi.dev/**", (route) => {
    requests++;
    return route.fulfill({
      json: [
        {
          meanings: [
            {
              partOfSpeech: "adjective",
              definitions: [{ definition: "Full of light.", example: "a luminous sky" }],
            },
          ],
        },
      ],
    });
  });
  await page.goto("/#/vocabulary");
  await expect(page.getByRole("button", { name: "Look up" })).toHaveCount(0);

  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByLabel("Dictionary lookup").check();
  await page.getByRole("link", { name: "Vocabulary" }).click();
  await page.getByLabel("Word", { exact: true }).fill("luminous");
  await page.getByRole("button", { name: "Look up" }).click();
  await page.getByRole("list", { name: "Definitions" }).getByRole("button").first().click();
  await expect(page.getByLabel("Definition")).toHaveValue("Full of light.");
  await expect(page.getByLabel("Part of speech")).toHaveValue("adjective");
  await expect(page.getByLabel("Example sentence")).toHaveValue("a luminous sky");
  expect(requests).toBe(1);
});
