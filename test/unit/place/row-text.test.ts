import { expect, test } from "bun:test";
import { firstLineOf } from "../../../src/place/row-text.ts";

test("the first line of several is the text before the first line break", () => {
  expect(firstLineOf("first\nsecond\nthird")).toBe("first");
});

test("the first line of one line is the line", () => {
  expect(firstLineOf("only")).toBe("only");
});

test("the first line of nothing is nothing", () => {
  expect(firstLineOf("")).toBe("");
});
