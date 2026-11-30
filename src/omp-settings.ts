import type { PluginSettingsStore } from "./plugin-settings-store.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { Settings } from "./settings.ts";
import type { StashSettings } from "./stash-settings.ts";

const PLUGIN = "@webdavis/omp-stash";
const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "alt+s",
  pickKey: "alt+shift+s",
  autoRestore: false,
  scope: "path",
};
const NAMES = Object.keys(DEFAULTS) as (keyof StashSettings)[];

function oneOf(allowed: unknown[]) {
  return (value: unknown) => allowed.includes(value);
}

function nonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value !== "";
}

const VALID: Record<keyof StashSettings, (value: unknown) => boolean> = {
  placement: oneOf(["above", "below"]),
  view: oneOf(["list", "summary", "preview"]),
  scope: oneOf(["path", "project", "all"]),
  listSize: oneOf([1, 2, 3]),
  autoRestore: (value) => typeof value === "boolean",
  stashKey: nonEmptyString,
  pickKey: nonEmptyString,
};

export class OmpSettings implements Settings {
  private settings = DEFAULTS;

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
      this.settings = DEFAULTS;
      this.notices.settingsUnreadable();
      return;
    }
    const settings: Record<string, unknown> = {};
    for (const name of NAMES) {
      const value = values[name];
      if (value === undefined) settings[name] = DEFAULTS[name];
      else if (VALID[name](value)) settings[name] = value;
      else {
        settings[name] = DEFAULTS[name];
        this.notices.settingRejected(name, value, DEFAULTS[name]);
      }
    }
    this.settings = settings as StashSettings;
  }
}
