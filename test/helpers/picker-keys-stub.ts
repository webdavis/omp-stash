import type { PickerCommand, PickerKey } from "../../src/picker.ts";
import type { PickerKeys } from "../../src/picker-keys.ts";

export class PickerKeysStub implements PickerKeys {
  constructor(private readonly commands: Record<string, PickerCommand>) {}

  commandFor(key: PickerKey): PickerCommand {
    return this.commands[key.id] ?? { do: "ignore" };
  }
}
