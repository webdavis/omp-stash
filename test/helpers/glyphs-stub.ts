import type { GlyphPreset, Glyphs, IconName } from "../../src/picker/glyphs.ts";

export class GlyphsStub implements Glyphs {
  constructor(private readonly shownPreset: GlyphPreset = "unicode") {}

  preset(): GlyphPreset {
    return this.shownPreset;
  }

  icon(name: IconName): string {
    return `<${name}>`;
  }
}
