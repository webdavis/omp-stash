import { expect, test } from "bun:test";
import { MeasuredTextCutter } from "../../../src/picker/measured-text-cutter.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("the width is what the measure says", () => {
  const { sut } = makeSUT();

  expect(sut.widthOf("日本")).toBe(4);
});

test("text that fits is left alone", () => {
  const { sut } = makeSUT();

  expect(sut.cut("fits", 4)).toBe("fits");
});

test("text that is too wide is cut and ends with an ellipsis", () => {
  const { sut } = makeSUT();

  expect(sut.cut("too wide", 4)).toBe("too…");
});

test("a wide character takes two columns", () => {
  const { sut } = makeSUT();

  expect(sut.cut("日本語のテキスト", 7)).toBe("日本語…");
});

test("an emoji made of several code points is dropped whole", () => {
  const { sut } = makeSUT();

  expect(sut.cut("ab👨‍👩‍👧cd", 4)).toBe("ab…");
});

test("an emoji made of several code points is kept whole", () => {
  const { sut } = makeSUT();

  expect(sut.cut("ab👨‍👩‍👧cd", 5)).toBe("ab👨‍👩‍👧…");
});

test("a text narrower than the width is padded with spaces up to it", () => {
  const { sut } = makeSUT();

  expect(sut.pad("日本", 6)).toBe("日本  ");
});

test("a text wider than the width is left as it is by padding", () => {
  const { sut } = makeSUT();

  expect(sut.pad("abcdef", 4)).toBe("abcdef");
});

test("a text cut at its start keeps the end that fits after an ellipsis", () => {
  const { sut } = makeSUT();

  expect(sut.cutStart("abcdefgh", 5)).toBe("…efgh");
});

test("a text that fits is left whole by a cut at its start", () => {
  const { sut } = makeSUT();

  expect(sut.cutStart("abc", 5)).toBe("abc");
});

function makeSUT() {
  const sut = new MeasuredTextCutter(Bun.stringWidth);
  trackForMemoryLeaks(sut, "MeasuredTextCutter");
  return { sut };
}
