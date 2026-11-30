import type { Admission } from "./admission.ts";
import type { ChipDetector } from "./chip-detector.ts";
import type { Verdict } from "./verdict.ts";

export class StashAdmission implements Admission {
  constructor(
    private readonly chips: ChipDetector,
    private readonly cap: number,
  ) {}

  check(text: string): Verdict {
    return { admitted: true };
  }
}
