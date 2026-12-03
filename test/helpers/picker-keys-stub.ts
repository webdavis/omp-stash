import type { PickerCommand, PickerKey } from "../../src/picker/picker.ts";
import type { PickerKeys } from "../../src/picker/picker-keys.ts";

export class PickerKeysStub implements PickerKeys {
  constructor(
    private readonly commands: Record<string, PickerCommand>,
    private readonly shownHints: string[] = [],
  ) {}

  commandFor(key: PickerKey): PickerCommand {
    return this.commands[key.id] ?? { do: "ignore" };
  }

  hints(): string[] {
    return this.shownHints;
  }
}
