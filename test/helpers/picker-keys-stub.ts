import type { PickerCommand, PickerEditCommand, PickerHint, PickerKey } from "../../src/picker/picker.ts";
import type { PickerKeys } from "../../src/picker/picker-keys.ts";

export class PickerKeysStub implements PickerKeys {
  constructor(
    private readonly commands: Record<string, PickerCommand>,
    private readonly shownHints: PickerHint[] = [],
    private readonly editCommands: Record<string, PickerEditCommand> = {},
    private readonly shownEditHints: PickerHint[] = [],
  ) {}

  editHints(): PickerHint[] {
    return this.shownEditHints;
  }

  editCommandFor(key: PickerKey): PickerEditCommand | undefined {
    return this.editCommands[key.id];
  }

  commandFor(key: PickerKey): PickerCommand {
    return this.commands[key.id] ?? { do: "ignore" };
  }

  hints(): PickerHint[] {
    return this.shownHints;
  }
}
