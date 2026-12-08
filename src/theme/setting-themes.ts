import type { Settings } from "../settings/settings.ts";
import { OMP, PLUM, type Palette } from "./palette.ts";
import type { ThemeFiles } from "./theme-files.ts";
import type { Themes } from "./themes.ts";

const BUILT_IN: Record<string, Palette> = { plum: PLUM, omp: OMP };

export class SettingThemes implements Themes {
  constructor(
    private readonly settings: Settings,
    private readonly folder: string,
    private readonly files: ThemeFiles,
  ) {}

  palette(): Palette {
    const name = this.settings.current().theme;
    if (Object.hasOwn(BUILT_IN, name)) return BUILT_IN[name]!;
    const { colors } = JSON.parse(this.files.text(`${this.folder}/${name}.json`) ?? "{}");
    return { ...PLUM, ...colors };
  }
}
