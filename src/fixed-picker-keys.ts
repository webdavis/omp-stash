import type { PickerCommand, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";

const COMMANDS: Record<string, PickerCommand> = {
  up: { do: "move", by: -1 },
  down: { do: "move", by: 1 },
  "ctrl+p": { do: "move", by: -1 },
  "ctrl+n": { do: "move", by: 1 },
  tab: { do: "cycle-scope" },
  enter: { do: "insert" },
  "ctrl+a": { do: "prepend" },
  "ctrl+e": { do: "append" },
  "ctrl+x": { do: "delete" },
  "ctrl+-": { do: "undo" },
  "ctrl+_": { do: "undo" },
  "ctrl+shift+-": { do: "undo" },
  escape: { do: "close" },
  "ctrl+c": { do: "close" },
  backspace: { do: "backspace" },
};

export class FixedPickerKeys implements PickerKeys {
  commandFor(key: PickerKey): PickerCommand {
    const command = COMMANDS[key.id];
    if (command) return command;
    if (key.printable) return { do: "type", text: key.printable };
    return { do: "ignore" };
  }
}
