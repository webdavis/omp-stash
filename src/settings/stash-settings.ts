import type { Scope } from "../draft/scope.ts";

export const PLACEMENTS = ["above", "below"] as const;
export const VIEWS = ["list", "summary", "preview"] as const;
export const LIST_SIZES = [1, 2, 3] as const;

export const DEFAULT_PICKER_KEYS = {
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

export type PickerKeySetting = keyof typeof DEFAULT_PICKER_KEYS;
export type Placement = (typeof PLACEMENTS)[number];
export type View = (typeof VIEWS)[number];
export type StashSettings = {
  placement: Placement;
  view: View;
  listSize: (typeof LIST_SIZES)[number];
  stashKey: string;
  pickKey: string;
  stashCopyKey: string;
  swapKey: string;
  autoRestore: boolean;
  scope: Scope;
  theme: string;
} & Record<PickerKeySetting, string>;

export const DEFAULT_SETTINGS: StashSettings = {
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
  ...DEFAULT_PICKER_KEYS,
};
