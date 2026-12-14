import { expect, test } from "bun:test";
import { clamped, moved } from "../../../src/vim/moved.ts";
import { linesOf } from "../../../src/vim/vim-lines.ts";

test("a move puts the cursor at the place vim asks for", () => {
  expect(moved(linesOf("retry\nloop", 0), { line: 1, col: 2 })).toMatchObject({ cursorLine: 1, cursorCol: 2 });
});

test("a move past the draft stops at its last line and that line's end", () => {
  expect(moved(linesOf("retry\nloop", 0), { line: 4, col: 9 })).toMatchObject({ cursorLine: 1, cursorCol: 4 });
});

test("in normal mode the cursor rests on the last character, not after it", () => {
  expect(clamped(linesOf("retry", 5), "normal").cursorCol).toBe(4);
  expect(clamped(linesOf("a👍🏽", 3), "normal").cursorCol).toBe(1);
});

test("in insert and visual modes the cursor may stay after the last character", () => {
  expect(clamped(linesOf("retry", 5), "insert").cursorCol).toBe(5);
  expect(clamped(linesOf("retry", 5), "visual").cursorCol).toBe(5);
});
