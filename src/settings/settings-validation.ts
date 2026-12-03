import { isKeyName, keyNamesIn } from "./key-name.ts";
import { SCOPES } from "../stash/scope.ts";
import { isShortcutName } from "./shortcut-name.ts";
import {
  DEFAULT_PICKER_KEYS,
  DEFAULT_SETTINGS,
  LIST_SIZES,
  PLACEMENTS,
  VIEWS,
  type PickerKeySetting,
  type StashSettings,
} from "./stash-settings.ts";

export type RejectedSetting = { name: keyof StashSettings; value: unknown; using: unknown };

const NAMES = Object.keys(DEFAULT_SETTINGS) as (keyof StashSettings)[];

function oneOf(allowed: readonly unknown[]) {
  return (value: unknown) => allowed.includes(value);
}

function oneShortcutName(value: unknown): boolean {
  return typeof value === "string" && isShortcutName(value);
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
  stashKey: oneShortcutName,
  pickKey: oneShortcutName,
  ...(Object.fromEntries(PICKER_KEY_NAMES.map((name) => [name, keyNames])) as Record<
    PickerKeySetting,
    typeof keyNames
  >),
};

export function validateSettings(values: Record<string, unknown>): {
  settings: StashSettings;
  rejected: RejectedSetting[];
} {
  const settings: Record<string, unknown> = {};
  const rejected: RejectedSetting[] = [];
  for (const name of NAMES) {
    const value = values[name];
    if (value === undefined) settings[name] = DEFAULT_SETTINGS[name];
    else if (VALID[name](value)) settings[name] = value;
    else {
      settings[name] = DEFAULT_SETTINGS[name];
      rejected.push({ name, value, using: DEFAULT_SETTINGS[name] });
    }
  }
  return { settings: settings as StashSettings, rejected };
}
