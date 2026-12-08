import { currentTheme } from "@oh-my-pi/pi-tui/theme/runtime";
import type { GlyphPreset, Glyphs, IconName } from "./glyphs.ts";

export class OmpGlyphs implements Glyphs {
  preset(): GlyphPreset {
    return currentTheme().symbols.preset;
  }

  icon(name: IconName): string {
    return currentTheme().symbols.icon(name);
  }
}
