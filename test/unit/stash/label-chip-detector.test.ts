import { expect, test } from "bun:test";
import { LabelChipDetector } from "../../../src/stash/label-chip-detector.ts";
import { trackForMemoryLeaks } from "../../helpers/track-for-memory-leaks.ts";

test("a plain prompt holds no chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("fix the bug");

  expect(result).toBe(false);
});

test("a paste label is a chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("📄 #1");

  expect(result).toBe(true);
});

test("an image label is a chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("📷 #1");

  expect(result).toBe(true);
});

test("a video label is a chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("🎬 #2");

  expect(result).toBe(true);
});

test("a label inside other text is found", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("look at 📄 #1 please");

  expect(result).toBe(true);
});

test("a glyph without a number is not a chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("📄 notes");

  expect(result).toBe(false);
});

test("a number without a glyph is not a chip", () => {
  const { sut } = makeSUT();

  const result = sut.holdsChip("see #1");

  expect(result).toBe(false);
});

function makeSUT() {
  const sut = new LabelChipDetector(["📄", "📷", "🎬"]);
  trackForMemoryLeaks(sut, "LabelChipDetector");
  return { sut };
}
