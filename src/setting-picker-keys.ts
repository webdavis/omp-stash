import type { PickerCommand, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";

type Binding = { keys: string[]; command: PickerCommand; hint?: string; shown?: string };

const TYPING_HINT = "type to filter";
const BINDINGS: Binding[] = [
  { keys: ["up", "ctrl+p"], command: { do: "move", by: -1 } },
  { keys: ["down", "ctrl+n"], command: { do: "move", by: 1 }, hint: "move", shown: "↑↓" },
  { keys: ["enter"], command: { do: "insert" }, hint: "insert" },
  { keys: ["ctrl+a"], command: { do: "prepend" }, hint: "at start" },
  { keys: ["ctrl+e"], command: { do: "append" }, hint: "at end" },
  { keys: ["ctrl+x"], command: { do: "delete" }, hint: "delete" },
  { keys: ["ctrl+-", "ctrl+_", "ctrl+shift+-"], command: { do: "undo" }, hint: "undo" },
  { keys: ["ctrl+space"], command: { do: "cycle-scope" }, hint: "scope" },
  { keys: ["escape", "ctrl+c"], command: { do: "close" }, hint: "close", shown: "esc" },
  { keys: ["backspace"], command: { do: "backspace" } },
];

export class SettingPickerKeys implements PickerKeys {
  commandFor(key: PickerKey): PickerCommand {
    const binding = BINDINGS.find(({ keys }) => keys.includes(key.id));
    if (binding) return binding.command;
    if (key.printable) return { do: "type", text: key.printable };
    return { do: "ignore" };
  }

  hints(): string[] {
    const actions = BINDINGS.flatMap(({ keys, hint, shown }) => (hint ? [`${shown ?? keys[0]} ${hint}`] : []));
    return [TYPING_HINT, ...actions];
  }
}
