import { expect, test } from "bun:test";
import { graphemesOf, linesOf, offsetOf, sliceOf } from "../../../src/vim/vim-lines.ts";

test("a draft reads as lines with the cursor's line and column", () => {
  expect(linesOf("retry\nthe loop", 8)).toEqual({ lines: ["retry", "the loop"], cursorLine: 1, cursorCol: 2 });
});

test("a cursor past the draft's end rests at the end", () => {
  expect(linesOf("retry", 9)).toEqual({ lines: ["retry"], cursorLine: 0, cursorCol: 5 });
});

test("a line and column turn back into an offset in the draft", () => {
  expect(offsetOf(["retry", "the loop"], { line: 1, col: 2 })).toBe(8);
});

test("a range across lines reads as text with its line breaks", () => {
  const lines = ["retry", "the", "loop"];

  expect(sliceOf(lines, { line: 0, col: 2 }, { line: 2, col: 2 }, false)).toBe("try\nthe\nlo");
  expect(sliceOf(lines, { line: 0, col: 2 }, { line: 1, col: 0 }, true)).toBe("retry\nthe");
});

test("text splits into whole characters", () => {
  expect(graphemesOf("a👍🏽b")).toEqual(["a", "👍🏽", "b"]);
});
