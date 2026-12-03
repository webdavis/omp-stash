import type { PickerModel } from "./picker-model.ts";

export interface PickerView {
  show(model: PickerModel): Promise<void>;
}
