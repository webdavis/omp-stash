import type { ChipDetector } from "./chip-detector.ts";

export class LabelChipDetector implements ChipDetector {
  constructor(private readonly glyphs: string[]) {}

  holdsChip(text: string): boolean {
    return this.glyphs.some((glyph) => text.includes(`${glyph} #1`));
  }
}
