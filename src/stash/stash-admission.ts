import type { Admission } from "./admission.ts";
import type { ChipDetector } from "./chip-detector.ts";
import type { Verdict } from "../draft/verdict.ts";
import { characterCount } from "../draft/character-count.ts";

export const MAX_DRAFT_CHARACTERS = 1_000_000;

export class StashAdmission implements Admission {
  constructor(
    private readonly chips: ChipDetector,
    private readonly cap: number,
  ) {}

  check(text: string): Verdict {
    if (this.chips.holdsChip(text)) return { admitted: false, reason: "chip" };
    if (text.length <= this.cap) return { admitted: true };
    if (characterCount(text) > this.cap) return { admitted: false, reason: "too long" };
    return { admitted: true };
  }
}
