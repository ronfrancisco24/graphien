import { expect, it } from "vitest";
import { parseTime, reminderDue } from "./reminders";

it("parses times", () => {
  expect(parseTime("19:30")).toBe(19 * 60 + 30);
  expect(parseTime("7:05")).toBe(7 * 60 + 5);
  expect(parseTime("24:00")).toBeNull();
  expect(parseTime("noon")).toBeNull();
});

it("is due once a day, after the time", () => {
  const before = new Date(2026, 11, 14, 18, 59);
  const after = new Date(2026, 11, 14, 19, 0);
  expect(reminderDue(before, "19:00", "")).toBe(false);
  expect(reminderDue(after, "19:00", "")).toBe(true);
  expect(reminderDue(after, "19:00", "2026-12-14")).toBe(false);
  expect(reminderDue(after, "19:00", "2026-12-13")).toBe(true);
  expect(reminderDue(after, "bad", "")).toBe(false);
});
