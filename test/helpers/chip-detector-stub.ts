import type { ChipDetector } from "../../src/stash/chip-detector.ts";

export class ChipDetectorStub implements ChipDetector {
  constructor(private readonly answer: boolean | undefined) {}

  holdsChip(): boolean {
    if (this.answer === undefined) throw new Error("the detector was asked");
    return this.answer;
  }
}
