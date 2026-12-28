import { expect, test } from "bun:test";
import { validateSettings } from "../../../src/settings/settings-validation.ts";
import type { StashSettings } from "../../../src/settings/stash-settings.ts";

const DEFAULTS: StashSettings = {
  placement: "above",
  view: "list",
  listSize: 2,
  stashKey: "ctrl+alt+s",
  pickKey: "ctrl+alt+p",
  stashCopyKey: "ctrl+alt+y",
  swapKey: "ctrl+alt+x",
  autoRestore: false,
  scope: "path",
  theme: "plum",
  pickerUpKeys: "up ctrl+p",
  pickerDownKeys: "down ctrl+n",
  pickerInsertKeys: "enter",
  pickerKeepKeys: "alt+i",
  pickerStartKeys: "alt+up alt+k",
  pickerEndKeys: "alt+down alt+j",
  pickerMarkKeys: "tab",
  pickerCopyKeys: "ctrl+y",
  pickerEditKeys: "alt+e",
  pickerSaveKeys: "ctrl+s",
  pickerCancelKeys: "ctrl+c",
  pickerEditorKeys: "ctrl+g",
  pickerDeleteKeys: "ctrl+x",
  pickerUndoKeys: "ctrl+- ctrl+_ ctrl+shift+-",
  pickerScopeKeys: "ctrl+space",
  pickerCloseKeys: "escape ctrl+c",
  pickerHelpKeys: "ctrl+/",
  pickerPreviewKeys: "alt+p",
  pickerRawKeys: "alt+r",
  pickerPreviewDownKeys: "ctrl+shift+n shift+down",
  pickerPreviewUpKeys: "ctrl+shift+p shift+up",
};

test("no stored values give every default", () => {
  expect(validateSettings({})).toEqual({ settings: DEFAULTS, rejected: [] });
});

test("a stored value replaces its default", () => {
  expect(validateSettings({ placement: "below" })).toEqual({
    settings: { ...DEFAULTS, placement: "below" },
    rejected: [],
  });
});

test("a value outside an enum uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ placement: "sideways" });

  expect(settings.placement).toBe(DEFAULTS.placement);
  expect(rejected).toEqual([{ name: "placement", value: "sideways", using: DEFAULTS.placement }]);
});

test("a list size outside 1 to 3 uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ listSize: 4 });

  expect(settings.listSize).toBe(DEFAULTS.listSize);
  expect(rejected).toEqual([{ name: "listSize", value: 4, using: DEFAULTS.listSize }]);
});

test("a value of the wrong type uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ autoRestore: 1 });

  expect(settings.autoRestore).toBe(DEFAULTS.autoRestore);
  expect(rejected).toEqual([{ name: "autoRestore", value: 1, using: DEFAULTS.autoRestore }]);
});

test("a stored picker key setting replaces its default", () => {
  expect(validateSettings({ pickerCloseKeys: "q escape" })).toEqual({
    settings: { ...DEFAULTS, pickerCloseKeys: "q escape" },
    rejected: [],
  });
});

test("a picker key setting that names no key uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ pickerCloseKeys: "  " });

  expect(settings.pickerCloseKeys).toBe(DEFAULTS.pickerCloseKeys);
  expect(rejected).toEqual([{ name: "pickerCloseKeys", value: "  ", using: DEFAULTS.pickerCloseKeys }]);
});

test("a picker key setting that holds an unknown key name uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ pickerCloseKeys: "esc ctrl+c" });

  expect(settings.pickerCloseKeys).toBe(DEFAULTS.pickerCloseKeys);
  expect(rejected).toEqual([{ name: "pickerCloseKeys", value: "esc ctrl+c", using: DEFAULTS.pickerCloseKeys }]);
});

test("a picker key whose modifiers are not in the order omp names them uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ pickerDeleteKeys: "shift+ctrl+x" });

  expect(settings.pickerDeleteKeys).toBe(DEFAULTS.pickerDeleteKeys);
  expect(rejected).toEqual([{ name: "pickerDeleteKeys", value: "shift+ctrl+x", using: DEFAULTS.pickerDeleteKeys }]);
});

test("an empty key uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "" });

  expect(settings.stashKey).toBe(DEFAULTS.stashKey);
  expect(rejected).toEqual([{ name: "stashKey", value: "", using: DEFAULTS.stashKey }]);
});

test("a key of only spaces uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "  " });

  expect(settings.stashKey).toBe(DEFAULTS.stashKey);
  expect(rejected).toEqual([{ name: "stashKey", value: "  ", using: DEFAULTS.stashKey }]);
});

test("a key setting that names two keys uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ pickKey: "alt+s alt+d" });

  expect(settings.pickKey).toBe(DEFAULTS.pickKey);
  expect(rejected).toEqual([{ name: "pickKey", value: "alt+s alt+d", using: DEFAULTS.pickKey }]);
});

test("a key setting that holds an unknown key name uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "escap" });

  expect(settings.stashKey).toBe(DEFAULTS.stashKey);
  expect(rejected).toEqual([{ name: "stashKey", value: "escap", using: DEFAULTS.stashKey }]);
});

test("a key setting that names one key is kept", () => {
  expect(validateSettings({ stashKey: "ctrl+k", pickKey: "f2" })).toEqual({
    settings: { ...DEFAULTS, stashKey: "ctrl+k", pickKey: "f2" },
    rejected: [],
  });
});

test("a key setting whose modifiers are in another order than omp names them is kept", () => {
  expect(validateSettings({ stashKey: "shift+alt+z", pickKey: "super+ctrl+p" })).toEqual({
    settings: { ...DEFAULTS, stashKey: "shift+alt+z", pickKey: "super+ctrl+p" },
    rejected: [],
  });
});

test("the default stash and pick keys are accepted as stored values", () => {
  expect(validateSettings({ stashKey: DEFAULTS.stashKey, pickKey: DEFAULTS.pickKey }).rejected).toEqual([]);
});

test("settings the extension does not know are ignored", () => {
  expect(validateSettings({ colour: "red" })).toStrictEqual({ settings: DEFAULTS, rejected: [] });
});

test("a view outside its values uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ view: "grid" });

  expect(settings.view).toBe(DEFAULTS.view);
  expect(rejected).toEqual([{ name: "view", value: "grid", using: DEFAULTS.view }]);
});

test("a scope outside its values uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ scope: "universe" });

  expect(settings.scope).toBe(DEFAULTS.scope);
  expect(rejected).toEqual([{ name: "scope", value: "universe", using: DEFAULTS.scope }]);
});

test("a pick key that is not text uses the default and is rejected", () => {
  const { settings, rejected } = validateSettings({ pickKey: 5 });

  expect(settings.pickKey).toBe(DEFAULTS.pickKey);
  expect(rejected).toEqual([{ name: "pickKey", value: 5, using: DEFAULTS.pickKey }]);
});

test.each(["omp", "mine", "dark-2"])("the theme name %p is kept", (theme) => {
  expect(validateSettings({ theme })).toEqual({ settings: { ...DEFAULTS, theme }, rejected: [] });
});

test.each(["", "Mine", "-dark", "../plum", "my theme", 5])(
  "a theme name that is not lower-case letters, digits and hyphens uses plum and is rejected: %p",
  (theme) => {
    const { settings, rejected } = validateSettings({ theme });

    expect(settings.theme).toBe("plum");
    expect(rejected).toEqual([{ name: "theme", value: theme, using: "plum" }]);
  },
);

test("a setting left unset is not rejected", () => {
  expect(validateSettings({ view: "summary" }).rejected).toEqual([]);
});

test("a stash key and a pick key that name the same key both use their defaults and are rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "ctrl+k", pickKey: "ctrl+k" });

  expect([settings.stashKey, settings.pickKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.pickKey]);
  expect(rejected).toEqual([
    { name: "stashKey", value: "ctrl+k", using: DEFAULTS.stashKey },
    { name: "pickKey", value: "ctrl+k", using: DEFAULTS.pickKey },
  ]);
});

test("a stash key and a pick key that name the same key in another modifier order both use their defaults and are rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "alt+shift+z", pickKey: "shift+alt+z" });

  expect([settings.stashKey, settings.pickKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.pickKey]);
  expect(rejected).toEqual([
    { name: "stashKey", value: "alt+shift+z", using: DEFAULTS.stashKey },
    { name: "pickKey", value: "shift+alt+z", using: DEFAULTS.pickKey },
  ]);
});

test("a stash key and a pick key that name the same key by an alias both use their defaults and are rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "alt+return", pickKey: "alt+enter" });

  expect([settings.stashKey, settings.pickKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.pickKey]);
  expect(rejected).toEqual([
    { name: "stashKey", value: "alt+return", using: DEFAULTS.stashKey },
    { name: "pickKey", value: "alt+enter", using: DEFAULTS.pickKey },
  ]);
});

test("a stash key that names the default pick key uses its default and is the only one rejected", () => {
  const { settings, rejected } = validateSettings({ stashKey: "alt+ctrl+p" });

  expect([settings.stashKey, settings.pickKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.pickKey]);
  expect(rejected).toEqual([{ name: "stashKey", value: "alt+ctrl+p", using: DEFAULTS.stashKey }]);
});

test("a pick key that names the default of a rejected stash key uses its default, and each key is rejected once", () => {
  const { settings, rejected } = validateSettings({ stashKey: "escap", pickKey: "ctrl+alt+s" });

  expect([settings.stashKey, settings.pickKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.pickKey]);
  expect(rejected).toEqual([
    { name: "stashKey", value: "escap", using: DEFAULTS.stashKey },
    { name: "pickKey", value: "ctrl+alt+s", using: DEFAULTS.pickKey },
  ]);
});

test("a swap key and a stash-a-copy key that name the same key both use their defaults and are rejected", () => {
  const { settings, rejected } = validateSettings({ swapKey: "ctrl+k", stashCopyKey: "ctrl+k" });

  expect([settings.stashCopyKey, settings.swapKey]).toEqual([DEFAULTS.stashCopyKey, DEFAULTS.swapKey]);
  expect(rejected).toEqual([
    { name: "stashCopyKey", value: "ctrl+k", using: DEFAULTS.stashCopyKey },
    { name: "swapKey", value: "ctrl+k", using: DEFAULTS.swapKey },
  ]);
});

test("a swap key that names the default stash key uses its default and is the only one rejected", () => {
  const { settings, rejected } = validateSettings({ swapKey: "ctrl+alt+s" });

  expect([settings.stashKey, settings.swapKey]).toEqual([DEFAULTS.stashKey, DEFAULTS.swapKey]);
  expect(rejected).toEqual([{ name: "swapKey", value: "ctrl+alt+s", using: DEFAULTS.swapKey }]);
});

test("a pick key that names the default stash-a-copy key uses its default and is the only one rejected", () => {
  const { settings, rejected } = validateSettings({ pickKey: "alt+ctrl+s" });

  expect([settings.pickKey, settings.stashCopyKey]).toEqual([DEFAULTS.pickKey, DEFAULTS.stashCopyKey]);
  expect(rejected).toEqual([{ name: "pickKey", value: "alt+ctrl+s", using: DEFAULTS.pickKey }]);
});
