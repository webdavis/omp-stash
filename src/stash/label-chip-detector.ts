import type { ChipDetector } from "./chip-detector.ts";

export const CHIP_GLYPHS = ["📄", "📷", "🎬", "\uf15c", "\uf03e", "\uf008"];

export class LabelChipDetector implements ChipDetector {
  private readonly pattern: RegExp;

  constructor(glyphs: string[]) {
    this.pattern = new RegExp(`(?:${glyphs.join("|")}) #\\d+`);
  }

  holdsChip(text: string): boolean {
    return this.pattern.test(text);
  }
}
