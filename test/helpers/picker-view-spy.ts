import type { PickerModel } from "../../src/picker/picker-model.ts";
import type { PickerView } from "../../src/picker/picker-view.ts";

export class PickerViewSpy implements PickerView {
  readonly shown: PickerModel[] = [];

  async show(model: PickerModel): Promise<void> {
    this.shown.push(model);
  }
}
