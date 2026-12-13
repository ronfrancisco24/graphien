import { expect, it } from "vitest";
import { nextReview, statusFor } from "./spacedReview";

const now = new Date("2026-12-14T00:00:00Z");

it("natural use climbs the intervals and caps at 30 days", () => {
  let interval = 1;
  const seen: number[] = [];
  for (let i = 0; i < 6; i++) {
    interval = nextReview(interval, true, now).intervalDays;
    seen.push(interval);
  }
  expect(seen).toEqual([3, 7, 14, 30, 30, 30]);
  expect(nextReview(3, true, now).nextReviewAt).toBe("2026-12-21T00:00:00.000Z");
});

it("awkward use goes back to one day", () => {
  expect(nextReview(14, false, now).intervalDays).toBe(1);
});

it("status follows usage", () => {
  expect(statusFor(0, 0)).toBe("new");
  expect(statusFor(2, 0)).toBe("practicing");
  expect(statusFor(4, 3)).toBe("confident");
});
