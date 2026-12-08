import type { PickerHint, PickerKey, PickerSnapshot } from "./picker.ts";
import type { PointerButton, PointerTarget } from "./pointer.ts";

export type PickerAnswer = "open" | "closed" | "external";

export interface PickerModel {
  snapshot(): PickerSnapshot;
  hints(): PickerHint[];
  press(key: PickerKey): PickerAnswer;
  point(target: PointerTarget, button: PointerButton): PickerAnswer;
  previewLimit(max: number): void;
  refresh(): boolean;
  handoff(): string[];
  returned(texts: (string | undefined)[] | "no editor"): void;
}
