import type { Settings } from "../settings/settings.ts";
import { OMP, PLUM, type Palette } from "./palette.ts";
import type { Themes } from "./themes.ts";

export class SettingThemes implements Themes {
  constructor(private readonly settings: Settings) {}

  palette(): Palette {
    return this.settings.current().theme === "omp" ? OMP : PLUM;
  }
}
