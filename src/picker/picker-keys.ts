import type { PickerCommand, PickerHint, PickerKey } from "./picker.ts";

export interface PickerKeys {
  commandFor(key: PickerKey): PickerCommand;
  hints(): PickerHint[];
}
