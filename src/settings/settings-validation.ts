import { isKeyName, keyNamesIn } from "./key-name.ts";
import { SCOPES } from "../draft/scope.ts";
import { isShortcutName } from "./shortcut-name.ts";
import { shortcutChord } from "./shortcut-chord.ts";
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

const THEME_NAME = /^[a-z0-9][a-z0-9-]*$/;

const PICKER_KEY_NAMES = Object.keys(DEFAULT_PICKER_KEYS) as PickerKeySetting[];

const VALID: Record<keyof StashSettings, (value: unknown) => boolean> = {
  placement: oneOf(PLACEMENTS),
  view: oneOf(VIEWS),
  scope: oneOf(SCOPES),
  theme: (value) => typeof value === "string" && THEME_NAME.test(value),
  listSize: oneOf(LIST_SIZES),
  autoRestore: (value) => typeof value === "boolean",
  stashKey: oneShortcutName,
  pickKey: oneShortcutName,
  stashCopyKey: oneShortcutName,
  swapKey: oneShortcutName,
  ...(Object.fromEntries(PICKER_KEY_NAMES.map((name) => [name, keyNames])) as Record<
    PickerKeySetting,
    typeof keyNames
  >),
};

const GLOBAL_KEYS = ["stashKey", "pickKey", "stashCopyKey", "swapKey"] as const;

export function validateSettings(values: Record<string, unknown>): {
  settings: StashSettings;
  rejected: RejectedSetting[];
} {
  const settings: Record<string, unknown> = {};
  const rejected: RejectedSetting[] = [];
  const reject = (name: keyof StashSettings) => {
    settings[name] = DEFAULT_SETTINGS[name];
    rejected.push({ name, value: values[name], using: DEFAULT_SETTINGS[name] });
  };
  for (const name of NAMES) {
    const value = values[name];
    if (value === undefined) settings[name] = DEFAULT_SETTINGS[name];
    else if (VALID[name](value)) settings[name] = value;
    else reject(name);
  }
  const chords = GLOBAL_KEYS.map((name) => shortcutChord(settings[name] as string));
  const clashing = GLOBAL_KEYS.filter(
    (_, index) => chords.indexOf(chords[index]) !== chords.lastIndexOf(chords[index]),
  );
  for (const name of clashing) if (settings[name] === values[name]) reject(name);
  return { settings: settings as StashSettings, rejected };
}
