import { expect, test } from "bun:test";
import { StashAdmission } from "../../src/stash-admission.ts";
import type { ChipDetector } from "../../src/chip-detector.ts";
import { trackForMemoryLeaks } from "../helpers/track-for-memory-leaks.ts";

test("constructing it does not ask the detector", () => {
  expect(() => makeSUT()).not.toThrow();
});

test("text with no chip and under the cap is admitted", () => {
  const { sut } = makeSUT({ chip: false, cap: 10 });

  const verdict = sut.check("short");

  expect(verdict).toEqual({ admitted: true });
});

test("text over the cap is refused as too long", () => {
  const { sut } = makeSUT({ chip: false, cap: 10 });

  const verdict = sut.check("a".repeat(11));

  expect(verdict).toEqual({ admitted: false, reason: "too long" });
});

test("text of exactly the cap is admitted", () => {
  const { sut } = makeSUT({ chip: false, cap: 10 });

  const verdict = sut.check("a".repeat(10));

  expect(verdict).toEqual({ admitted: true });
});

test("text over the cap in UTF-16 units but not in characters is admitted", () => {
  const { sut } = makeSUT({ chip: false, cap: 10 });

  const verdict = sut.check("😀".repeat(10));

  expect(verdict).toEqual({ admitted: true });
});

test("text holding a chip is refused as a chip", () => {
  const { sut } = makeSUT({ chip: true, cap: 10 });

  const verdict = sut.check("📄 #1");

  expect(verdict).toEqual({ admitted: false, reason: "chip" });
});

test("text over the cap that holds a chip is refused as a chip", () => {
  const { sut } = makeSUT({ chip: true, cap: 5 });

  const verdict = sut.check("📄 #1 and more");

  expect(verdict).toEqual({ admitted: false, reason: "chip" });
});

class ChipDetectorStub implements ChipDetector {
  constructor(private readonly answer: boolean | undefined) {}

  holdsChip(): boolean {
    if (this.answer === undefined) throw new Error("the detector was asked");
    return this.answer;
  }
}

function makeSUT({ chip, cap = 10 }: { chip?: boolean; cap?: number } = {}) {
  const detector = new ChipDetectorStub(chip);
  const sut = new StashAdmission(detector, cap);
  trackForMemoryLeaks(sut, "StashAdmission");
  trackForMemoryLeaks(detector, "ChipDetectorStub");
  return { sut, detector };
}
