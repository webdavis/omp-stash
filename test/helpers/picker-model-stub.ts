import type { PickerKey, PickerSnapshot } from "../../src/picker.ts";
import type { PickerModel } from "../../src/picker-model.ts";

export class PickerModelStub implements PickerModel {
  readonly messages: string[] = [];
  answer: "open" | "closed" = "open";

  constructor(public shown: PickerSnapshot = { scope: "path", query: "", rows: [] }) {}

  snapshot(): PickerSnapshot {
    return this.shown;
  }

  press(key: PickerKey): "open" | "closed" {
    this.messages.push(`press ${key.id} ${key.printable}`);
    return this.answer;
  }
}
