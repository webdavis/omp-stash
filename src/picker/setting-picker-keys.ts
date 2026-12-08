import { keyNamesIn } from "../settings/key-name.ts";
import { keyLabelOf, keyPairLabelOf } from "./key-label.ts";
import type { PickerCommand, PickerEditCommand, PickerHint, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";
import { readlineEditFor } from "../editor/readline-keys.ts";
import type { Settings } from "../settings/settings.ts";
import type { PickerKeySetting } from "../settings/stash-settings.ts";

type Action = {
  setting: PickerKeySetting;
  command: PickerCommand;
  hint?: string;
  compact?: true;
  pairedWith?: PickerKeySetting;
};

const ACTIONS: Action[] = [
  { setting: "pickerUpKeys", command: { do: "move", by: -1 }, hint: "move", pairedWith: "pickerDownKeys" },
  { setting: "pickerDownKeys", command: { do: "move", by: 1 } },
  { setting: "pickerInsertKeys", command: { do: "insert" }, hint: "insert", compact: true },
  { setting: "pickerKeepKeys", command: { do: "insert-keep" }, hint: "keep" },
  { setting: "pickerStartKeys", command: { do: "prepend" }, hint: "above" },
  { setting: "pickerEndKeys", command: { do: "append" }, hint: "below" },
  { setting: "pickerMarkKeys", command: { do: "mark" }, hint: "select" },
  { setting: "pickerCopyKeys", command: { do: "copy" }, hint: "copy" },
  { setting: "pickerEditKeys", command: { do: "edit-draft" }, hint: "edit" },
  { setting: "pickerEditorKeys", command: { do: "external" }, hint: "editor" },
  { setting: "pickerDeleteKeys", command: { do: "delete" }, hint: "delete" },
  { setting: "pickerUndoKeys", command: { do: "undo" }, hint: "undo" },
  { setting: "pickerScopeKeys", command: { do: "cycle-scope" }, hint: "scope" },
  { setting: "pickerPreviewKeys", command: { do: "preview" }, hint: "preview", compact: true },
  { setting: "pickerRawKeys", command: { do: "raw" }, hint: "raw" },
  {
    setting: "pickerPreviewUpKeys",
    command: { do: "scroll-preview", by: -1 },
    hint: "scroll",
    pairedWith: "pickerPreviewDownKeys",
  },
  { setting: "pickerPreviewDownKeys", command: { do: "scroll-preview", by: 1 } },
  { setting: "pickerCloseKeys", command: { do: "close" }, hint: "close", compact: true },
  { setting: "pickerHelpKeys", command: { do: "help" }, hint: "all keys", compact: true },
];

const EDIT_ACTIONS: { setting: PickerKeySetting; command: PickerEditCommand; hint: string }[] = [
  { setting: "pickerSaveKeys", command: "save", hint: "save" },
  { setting: "pickerCancelKeys", command: "cancel", hint: "cancel" },
  { setting: "pickerEditorKeys", command: "external", hint: "editor" },
];

export class SettingPickerKeys implements PickerKeys {
  constructor(private readonly settings: Settings) {}

  commandFor(key: PickerKey): PickerCommand {
    const settings = this.settings.current();
    const actions = ACTIONS.filter(({ setting }) => keyNamesIn(settings[setting]).includes(key.id));
    const action = actions.find(({ command }) => command.do === "close") ?? actions.at(-1);
    if (action) return action.command;
    const edit = readlineEditFor(key.id);
    if (edit) return { do: "edit", edit };
    if (key.printable) return { do: "type", text: key.printable };
    return { do: "ignore" };
  }

  editCommandFor(key: PickerKey): PickerEditCommand | undefined {
    const settings = this.settings.current();
    return EDIT_ACTIONS.find(({ setting }) => keyNamesIn(settings[setting]).includes(key.id))?.command;
  }

  editHints(): PickerHint[] {
    const settings = this.settings.current();
    return EDIT_ACTIONS.map(({ setting, hint }) => ({ key: keyLabelOf(settings[setting]), does: hint, compact: true }));
  }

  hints(): PickerHint[] {
    const settings = this.settings.current();
    return ACTIONS.flatMap(({ setting, hint, compact, pairedWith }) => {
      if (!hint) return [];
      const key = pairedWith ? keyPairLabelOf(settings[setting], settings[pairedWith]) : keyLabelOf(settings[setting]);
      return [{ key, does: hint, ...(compact && { compact }) }];
    });
  }
}
