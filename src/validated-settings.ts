import { isKeyName, keyNamesIn } from "./key-name.ts";
import type { PluginSettingsStore } from "./plugin-settings-store.ts";
import { SCOPES } from "./scope.ts";
import type { SetupNotices } from "./setup-notices.ts";
import type { Settings } from "./settings.ts";
import {
  DEFAULT_PICKER_KEYS,
  DEFAULT_SETTINGS,
  LIST_SIZES,
  PLACEMENTS,
  VIEWS,
  type PickerKeySetting,
  type StashSettings,
} from "./stash-settings.ts";

const PLUGIN = "@webdavis/omp-stash";
const NAMES = Object.keys(DEFAULT_SETTINGS) as (keyof StashSettings)[];

function oneOf(allowed: readonly unknown[]) {
  return (value: unknown) => allowed.includes(value);
}

function nonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value !== "";
}

function keyNames(value: unknown): boolean {
  return typeof value === "string" && keyNamesIn(value).every(isKeyName);
}

const PICKER_KEY_NAMES = Object.keys(DEFAULT_PICKER_KEYS) as PickerKeySetting[];

const VALID: Record<keyof StashSettings, (value: unknown) => boolean> = {
  placement: oneOf(PLACEMENTS),
  view: oneOf(VIEWS),
  scope: oneOf(SCOPES),
  listSize: oneOf(LIST_SIZES),
  autoRestore: (value) => typeof value === "boolean",
  stashKey: nonEmptyString,
  pickKey: nonEmptyString,
  ...(Object.fromEntries(PICKER_KEY_NAMES.map((name) => [name, keyNames])) as Record<
    PickerKeySetting,
    typeof keyNames
  >),
};

export class ValidatedSettings implements Settings {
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
    const settings: Record<string, unknown> = {};
    for (const name of NAMES) {
      const value = values[name];
      if (value === undefined) settings[name] = DEFAULT_SETTINGS[name];
      else if (VALID[name](value)) settings[name] = value;
      else {
        settings[name] = DEFAULT_SETTINGS[name];
        this.notices.settingRejected(name, value, DEFAULT_SETTINGS[name]);
      }
    }
    this.settings = settings as StashSettings;
  }
}
