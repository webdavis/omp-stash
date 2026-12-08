import type { PluginSettingsStore } from "./plugin-settings-store.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { Settings } from "./settings.ts";
import type { SettingsLoader } from "./settings-loader.ts";
import { validateSettings } from "./settings-validation.ts";
import { DEFAULT_SETTINGS, type StashSettings } from "./stash-settings.ts";

const PLUGIN = "@webdavis/omp-stash";

export class ValidatedSettings implements Settings, SettingsLoader {
  private settings = DEFAULT_SETTINGS;

  constructor(
    private readonly store: PluginSettingsStore,
    private readonly notices: Pick<SetupNotices, "settingRejected" | "settingsUnreadable">,
  ) {}

  current(): StashSettings {
    return this.settings;
  }

  async load(cwd: string): Promise<void> {
    let values: Record<string, unknown>;
    try {
      values = await this.store.read(PLUGIN, cwd);
    } catch {
      this.settings = DEFAULT_SETTINGS;
      this.notices.settingsUnreadable();
      return;
    }
    const { settings, rejected } = validateSettings(values);
    this.settings = settings;
    for (const { name, value, using } of rejected) this.notices.settingRejected(name, value, using);
  }
}
