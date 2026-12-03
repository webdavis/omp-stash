import { expect, test } from "bun:test";
import { isFresh } from "../../../src/place/cache-freshness.ts";

test("an entry younger than the cache time is fresh", () => {
  expect(isFresh(1_000, 30_999, 30_000)).toBe(true);
});

test("an entry as old as the cache time is not fresh", () => {
  expect(isFresh(1_000, 31_000, 30_000)).toBe(false);
});

test("an entry older than the cache time is not fresh", () => {
  expect(isFresh(1_000, 90_000, 30_000)).toBe(false);
});
