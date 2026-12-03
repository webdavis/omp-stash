import { expect, test } from "bun:test";
import { relativeAgeOf } from "../../../src/picker/relative-age.ts";

const NOW = new Date("2026-01-10T12:00:00.000Z");
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test("under a minute reads now", () => {
  expect(relativeAgeOf(ago(30_000), NOW)).toBe("now");
});

test("an unknown time reads ?", () => {
  expect(relativeAgeOf(undefined, NOW)).toBe("?");
});

test("minutes read as minutes", () => {
  expect(relativeAgeOf(ago(5 * MINUTE), NOW)).toBe("5m");
});

test("hours read as hours", () => {
  expect(relativeAgeOf(ago(3 * HOUR + 20 * MINUTE), NOW)).toBe("3h");
});

test("days read as days", () => {
  expect(relativeAgeOf(ago(2 * DAY + 5 * HOUR), NOW)).toBe("2d");
});

test("a time in the future reads now", () => {
  expect(relativeAgeOf(ago(-5 * MINUTE), NOW)).toBe("now");
});

function ago(milliseconds: number): Date {
  return new Date(NOW.getTime() - milliseconds);
}
