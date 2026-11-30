import type { ChipDetector } from "./chip-detector.ts";

export class StashAdmission {
  constructor(
    private readonly chips: ChipDetector,
    private readonly cap: number,
  ) {}
}
