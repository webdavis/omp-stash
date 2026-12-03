import { expect, test } from "bun:test";
import { isBlank } from "../../../src/draft/blank-text.ts";

test("the empty text is blank", () => {
  expect(isBlank("")).toBe(true);
});

test("a letter makes a text not blank", () => {
  expect(isBlank("a")).toBe(false);
});

test("spaces, tabs and newlines are blank", () => {
  expect(isBlank(" \t\n\r ")).toBe(true);
});

test("non-breaking spaces are not blank, as in the database check", () => {
  expect(isBlank("\u00a0")).toBe(false);
});
