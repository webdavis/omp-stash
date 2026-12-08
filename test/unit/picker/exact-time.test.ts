import { expect, test } from "bun:test";
import { exactTimeOf } from "../../../src/picker/exact-time.ts";

const NOW = new Date(2026, 11, 8, 15, 0);

test("a time earlier today reads today and the clock time", () => {
  expect(exactTimeOf(new Date(2026, 11, 8, 14, 32), NOW)).toBe("today 14:32");
});

test("a time on another day reads the month, the day and the clock time", () => {
  expect(exactTimeOf(new Date(2026, 11, 5, 9, 12), NOW)).toBe("Dec 5 09:12");
});

test("a time on the same day of another year reads as a date", () => {
  expect(exactTimeOf(new Date(2025, 11, 8, 9, 12), NOW)).toBe("Dec 8 09:12");
});

test("an unknown time reads as nothing", () => {
  expect(exactTimeOf(undefined, NOW)).toBe("");
});
