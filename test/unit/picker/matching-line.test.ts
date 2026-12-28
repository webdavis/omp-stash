import { expect, test } from "bun:test";
import { matchingLineOf } from "../../../src/picker/matching-line.ts";

const TEXT = "first line\nsecond line\nthird has the fix";

test("a match below the first line gives that line, its number and its matches", () => {
  const at = TEXT.indexOf("fix");

  const line = matchingLineOf(TEXT, [at, at + 1, at + 2]);

  expect(line).toEqual({ number: 3, text: "third has the fix", hits: [14, 15, 16] });
});

test("the line is the one holding the first match, with only its own matches", () => {
  const second = TEXT.indexOf("second");
  const third = TEXT.indexOf("third");

  const line = matchingLineOf(TEXT, [second, third]);

  expect(line).toEqual({ number: 2, text: "second line", hits: [0] });
});

test("a match on the first line gives no line", () => {
  const line = matchingLineOf(TEXT, [0, TEXT.indexOf("fix")]);

  expect(line).toBeUndefined();
});

test("no matches give no line", () => {
  const line = matchingLineOf(TEXT, []);

  expect(line).toBeUndefined();
});
