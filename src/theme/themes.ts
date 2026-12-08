import type { Palette } from "./palette.ts";

export interface Themes {
  palette(): Palette;
  changed(): boolean;
}
