import type { PickerCommand, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";

type Binding = { keys: string[]; command: PickerCommand };

const BINDINGS: Binding[] = [
  { keys: ["up", "ctrl+p"], command: { do: "move", by: -1 } },
  { keys: ["down", "ctrl+n"], command: { do: "move", by: 1 } },
  { keys: ["enter"], command: { do: "insert" } },
  { keys: ["ctrl+a"], command: { do: "prepend" } },
  { keys: ["ctrl+e"], command: { do: "append" } },
  { keys: ["ctrl+x"], command: { do: "delete" } },
  { keys: ["ctrl+-", "ctrl+_", "ctrl+shift+-"], command: { do: "undo" } },
  { keys: ["tab"], command: { do: "cycle-scope" } },
  { keys: ["escape", "ctrl+c"], command: { do: "close" } },
  { keys: ["backspace"], command: { do: "backspace" } },
];

export class FixedPickerKeys implements PickerKeys {
  commandFor(key: PickerKey): PickerCommand {
    const binding = BINDINGS.find(({ keys }) => keys.includes(key.id));
    if (binding) return binding.command;
    if (key.printable) return { do: "type", text: key.printable };
    return { do: "ignore" };
  }
}
