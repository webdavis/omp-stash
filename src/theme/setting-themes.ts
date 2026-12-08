import type { Settings } from "../settings/settings.ts";
import { OMP, PLUM, type Palette } from "./palette.ts";
import type { ThemeFiles } from "./theme-files.ts";
import type { ThemeNotices } from "./theme-notices.ts";
import type { Themes } from "./themes.ts";

const BUILT_IN: Record<string, Palette> = { plum: PLUM, omp: OMP };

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
    return { ...PLUM, ...JSON.parse(text).colors };
  }
}
