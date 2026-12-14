import type { PickerHint, PickerKey, PickerSnapshot } from "../../src/picker/picker.ts";
import type { PickerAnswer, PickerModel } from "../../src/picker/picker-model.ts";
import type { PointerButton, PointerTarget } from "../../src/picker/pointer.ts";

export class PickerModelSpy implements PickerModel {
  readonly messages: string[] = [];
  answer: PickerAnswer = "open";
  handed: string[] = [];
  shownHints: PickerHint[] = [];
  changed = false;

  constructor(
    public shown: PickerSnapshot = {
      scope: "path",
      scopes: [],
      total: 0,
      scoped: [],
      help: false,
      query: "",
      cursor: 0,
      rows: [],
    },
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

  refresh(): boolean {
    this.messages.push("refresh");
    return this.changed;
  }

  handoff(): string[] {
    this.messages.push("handoff");
    return this.handed;
  }

  returned(texts: (string | undefined)[] | "no editor"): void {
    this.messages.push(`returned ${JSON.stringify(texts)}`);
  }

  press(key: PickerKey): PickerAnswer {
    this.messages.push(`press ${key.id} ${key.printable}`);
    return this.answer;
  }

  point(target: PointerTarget, button: PointerButton): PickerAnswer {
    this.messages.push(`point ${JSON.stringify(target)} ${button}`);
    return this.answer;
  }
}
