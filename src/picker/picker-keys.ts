import type { PickerCommand, PickerEditCommand, PickerHint, PickerKey } from "./picker.ts";

export interface PickerKeys {
  commandFor(key: PickerKey): PickerCommand;
  editCommandFor(key: PickerKey): PickerEditCommand | undefined;
  hints(): PickerHint[];
  editHints(): PickerHint[];
}
