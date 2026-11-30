import type { Draft } from "../../src/draft.ts";
import type { PickerSnapshot } from "../../src/picker.ts";
import type { PickerList } from "../../src/picker-list.ts";

export class PickerListSpy implements PickerList {
  readonly messages: string[] = [];

  constructor(
    private readonly chosen: Draft | undefined,
    private readonly shown: PickerSnapshot,
  ) {}

  type(text: string): void {
    this.messages.push(`type ${text}`);
  }

  backspace(): void {
    this.messages.push("backspace");
  }

  move(by: -1 | 1): void {
    this.messages.push(`move ${by}`);
  }

  cycleScope(): void {
    this.messages.push("cycleScope");
  }

  selected(): Draft | undefined {
    return this.chosen;
  }

  snapshot(): PickerSnapshot {
    return this.shown;
  }
}
