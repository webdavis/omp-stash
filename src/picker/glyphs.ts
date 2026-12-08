export type GlyphPreset = "nerd" | "unicode" | "ascii";
export type IconName = "folder" | "branch" | "time";

export interface Glyphs {
  preset(): GlyphPreset;
  icon(name: IconName): string;
}
