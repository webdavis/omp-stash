import { expect, test } from "bun:test";
import { SQLITE_BUSY, SQLITE_LOCKED, hasSqliteCode } from "../../../src/database/sqlite-error.ts";

test("an error carrying the code matches", () => {
  expect(hasSqliteCode({ code: "SQLITE_BUSY" }, SQLITE_BUSY)).toBe(true);
});

test("an extended code matches its base code", () => {
  expect(hasSqliteCode({ code: "SQLITE_BUSY_SNAPSHOT" }, SQLITE_BUSY)).toBe(true);
});

test("any of several codes matches", () => {
  expect(hasSqliteCode({ code: "SQLITE_LOCKED" }, SQLITE_BUSY, SQLITE_LOCKED)).toBe(true);
});

test("another code does not match", () => {
  expect(hasSqliteCode({ code: "SQLITE_FULL" }, SQLITE_BUSY)).toBe(false);
});

test("an error with no code does not match", () => {
  expect(hasSqliteCode(new Error("plain"), SQLITE_BUSY)).toBe(false);
});
