import type { Settings } from "../settings/settings.ts";
import { OMP, PLUM, type Palette, type Slot } from "./palette.ts";
import type { ThemeFiles } from "./theme-files.ts";
import type { ThemeNotices } from "./theme-notices.ts";
import type { Themes } from "./themes.ts";

const BUILT_IN: Record<string, Palette> = { plum: PLUM, omp: OMP };
const HEX = /^#[0-9a-fA-F]{6}$/;

type ReadFile = { path: string; modified: number; palette: Palette };

export class SettingThemes implements Themes {
  private read: ReadFile | undefined;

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
    const modified = this.files.modified(path);
    if (modified === undefined) {
      this.notices.noFile(name, path);
      return PLUM;
    }
    if (this.read?.path !== path || this.read.modified !== modified) {
      this.read = { path, modified, palette: this.fileAt(name, path) };
    }
    return this.read.palette;
  }

  private fileAt(name: string, path: string): Palette {
    const colors = colorsIn(this.files.text(path) ?? "");
    if (colors === undefined) {
      this.notices.notTheme(name, path);
      return PLUM;
    }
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
