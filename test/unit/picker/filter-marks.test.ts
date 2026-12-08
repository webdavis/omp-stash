import { expect, test } from "bun:test";
import { filterMarksOf } from "../../../src/picker/filter-marks.ts";

test("each run of the text that equals a filter word is marked as the text writes it", () => {
  const marks = filterMarksOf("Retry the retry loop", "retry LOOP");

  expect(marks).toEqual(["Retry", "retry", "loop"]);
});

test("a run that shows twice is marked once", () => {
  const marks = filterMarksOf("loop and loop", "loop");

  expect(marks).toEqual(["loop"]);
});

test("a filter word is matched as written, not as a pattern", () => {
  const marks = filterMarksOf("a.b axb", "a.b");

  expect(marks).toEqual(["a.b"]);
});

test("at most twenty runs are marked", () => {
  const words = Array.from({ length: 25 }, (_, index) => `w${index}x`);

  const marks = filterMarksOf(words.join(" "), words.join(" "));

  expect(marks).toEqual(words.slice(0, 20));
});

test("an empty filter marks nothing", () => {
  const marks = filterMarksOf("fix the loop", "  ");

  expect(marks).toEqual([]);
});
