import type { PickerHint, PickerKey, PickerSnapshot } from "./picker.ts";

export interface PickerModel {
  snapshot(): PickerSnapshot;
  hints(): PickerHint[];
  press(key: PickerKey): "open" | "closed";
  previewLimit(max: number): void;
}
