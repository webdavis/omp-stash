import type { Settings } from "../settings/settings.ts";
import { OMP, PLUM, type Palette, type Slot } from "./palette.ts";
import type { ThemeFiles } from "./theme-files.ts";
import type { ThemeNotices } from "./theme-notices.ts";
import type { Themes } from "./themes.ts";

const BUILT_IN: Record<string, Palette> = { plum: PLUM, omp: OMP };
const HEX = /^#[0-9a-fA-F]{6}$/;

export class SettingThemes implements Themes {
  constructor(
    private readonly settings: Settings,
    private readonly folder: string,
    private readonly files: ThemeFiles,
    private readonly notices: ThemeNotices,
  ) {}

  palette(): Palette {
    const name = this.settings.current().theme;
    if (Object.hasOwn(BUILT_IN, name)) return BUILT_IN[name]!;
    const path = `${this.folder}/${name}.json`;
    const text = this.files.text(path);
    if (text === undefined) {
      this.notices.noFile(name, path);
      return PLUM;
    }
    const colors = colorsIn(text);
    if (colors === undefined) {
      this.notices.notTheme(name, path);
      return PLUM;
    }
    return this.fileOver(name, colors);
  }

  private fileOver(name: string, colors: object): Palette {
    const palette = { ...PLUM };
    for (const [slot, value] of Object.entries(colors)) {
      if (Object.hasOwn(PLUM, slot) && typeof value === "string" && HEX.test(value)) palette[slot as Slot] = value;
      else this.notices.notColour(name, slot, value);
    }
    return palette;
  }
}

function colorsIn(text: string): object | undefined {
  try {
    const colors = JSON.parse(text)?.colors;
    return typeof colors === "object" && colors !== null && !Array.isArray(colors) ? colors : undefined;
  } catch {
    return undefined;
  }
}
