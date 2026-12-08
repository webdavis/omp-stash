import type { Palette } from "../../src/theme/palette.ts";
import type { Themes } from "../../src/theme/themes.ts";

export class ThemesStub implements Themes {
  isChanged = false;

  constructor(public current: Palette) {}

  palette(): Palette {
    return this.current;
  }

  changed(): boolean {
    return this.isChanged;
  }
}
