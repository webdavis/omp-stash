import type { PickerHint, PickerKey, PickerSnapshot } from "../../src/picker/picker.ts";
import type { PickerModel } from "../../src/picker/picker-model.ts";

export class PickerModelSpy implements PickerModel {
  readonly messages: string[] = [];
  answer: "open" | "closed" = "open";
  shownHints: PickerHint[] = [];

  constructor(
    public shown: PickerSnapshot = { scope: "path", scopes: [], total: 0, help: false, query: "", cursor: 0, rows: [] },
  ) {}

  hints(): PickerHint[] {
    return this.shownHints;
  }

  snapshot(): PickerSnapshot {
    return this.shown;
  }

  previewLimit(max: number): void {
    this.messages.push(`previewLimit ${max}`);
  }

  press(key: PickerKey): "open" | "closed" {
    this.messages.push(`press ${key.id} ${key.printable}`);
    return this.answer;
  }
}
