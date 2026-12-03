import { keyNamesIn } from "./key-name.ts";
import type { PickerCommand, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";
import type { Settings } from "./settings.ts";
import type { PickerKeySetting } from "./stash-settings.ts";

type Action = { setting: PickerKeySetting; command: PickerCommand; hint?: string };

const TYPING_HINT = "type to filter";
const BACKSPACE = "backspace";
const ACTIONS: Action[] = [
  { setting: "pickerUpKeys", command: { do: "move", by: -1 } },
  { setting: "pickerDownKeys", command: { do: "move", by: 1 }, hint: "↑↓ move" },
  { setting: "pickerInsertKeys", command: { do: "insert" }, hint: "enter insert" },
  { setting: "pickerStartKeys", command: { do: "prepend" }, hint: "ctrl+a at start" },
  { setting: "pickerEndKeys", command: { do: "append" }, hint: "ctrl+e at end" },
  { setting: "pickerDeleteKeys", command: { do: "delete" }, hint: "ctrl+x delete" },
  { setting: "pickerUndoKeys", command: { do: "undo" }, hint: "ctrl+- undo" },
  { setting: "pickerScopeKeys", command: { do: "cycle-scope" }, hint: "ctrl+space scope" },
  { setting: "pickerCloseKeys", command: { do: "close" }, hint: "esc close" },
];

export class SettingPickerKeys implements PickerKeys {
  constructor(private readonly settings: Settings) {}

  commandFor(key: PickerKey): PickerCommand {
    const settings = this.settings.current();
    const action = ACTIONS.find(({ setting }) => keyNamesIn(settings[setting]).includes(key.id));
    if (action) return action.command;
    if (key.id === BACKSPACE) return { do: "backspace" };
    if (key.printable) return { do: "type", text: key.printable };
    return { do: "ignore" };
  }

  hints(): string[] {
    return [TYPING_HINT, ...ACTIONS.flatMap(({ hint }) => (hint ? [hint] : []))];
  }
}
