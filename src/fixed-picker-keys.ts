import type { PickerCommand, PickerKey } from "./picker.ts";
import type { PickerKeys } from "./picker-keys.ts";

export class FixedPickerKeys implements PickerKeys {
  commandFor(key: PickerKey): PickerCommand {
    return { do: "move", by: -1 };
  }
}
