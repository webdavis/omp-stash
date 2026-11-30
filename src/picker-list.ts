import type { Draft } from "./draft.ts";
import type { PickerSnapshot } from "./picker.ts";

export interface PickerList {
  type(text: string): void;
  backspace(): void;
  move(by: -1 | 1): void;
  cycleScope(): void;
  selected(): Draft | undefined;
  snapshot(): PickerSnapshot;
}
