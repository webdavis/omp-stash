import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { wrapRows } from "../../../src/picker/wrap-rows.ts";

const CUTTER = new MeasuredTextCutter(Bun.stringWidth);

function shown(text: string, width: number): string[] {
  return wrapRows(text, width, CUTTER).map(({ from, to }) => text.slice(from, to));
}

test("a line that fits is one row", () => {
  expect(wrapRows("fix it", 10, CUTTER)).toEqual([{ from: 0, to: 6 }]);
});

test("each line starts a row, and a blank line is an empty row", () => {
  expect(wrapRows("one\n\ntwo", 10, CUTTER)).toEqual([
    { from: 0, to: 3 },
    { from: 4, to: 4 },
    { from: 5, to: 8 },
  ]);
});

test("a long line breaks after the last word that fits", () => {
  expect(shown("the quick brown fox", 10)).toEqual(["the quick", "brown fox"]);
});

test("the spaces at a break start no row", () => {
  expect(wrapRows("the quick   brown", 9, CUTTER)).toEqual([
    { from: 0, to: 9 },
    { from: 12, to: 17 },
  ]);
});

test("a word longer than the width breaks inside the word", () => {
  expect(shown("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
});

test("a wide character takes two cells", () => {
  expect(shown("日本語", 4)).toEqual(["日本", "語"]);
});

test("a width too narrow for one character still shows each character", () => {
  expect(shown("日本", 1)).toEqual(["日", "本"]);
});
