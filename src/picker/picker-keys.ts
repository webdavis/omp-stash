import type { PickerCommand, PickerKey } from "./picker.ts";

export interface PickerKeys {
  commandFor(key: PickerKey): PickerCommand;
  hints(): string[];
}
