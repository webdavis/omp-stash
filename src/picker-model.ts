import type { PickerKey, PickerSnapshot } from "./picker.ts";

export interface PickerModel {
  snapshot(): PickerSnapshot;
  press(key: PickerKey): "open" | "closed";
}
