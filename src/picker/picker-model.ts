import type { PickerKey, PickerSnapshot } from "./picker.ts";

export interface PickerModel {
  snapshot(): PickerSnapshot;
  hints(): string[];
  press(key: PickerKey): "open" | "closed";
}
