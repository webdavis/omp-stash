import type { PickerHint, PickerKey, PickerSnapshot } from "./picker.ts";

export type PickerAnswer = "open" | "closed" | "external";

export interface PickerModel {
  snapshot(): PickerSnapshot;
  hints(): PickerHint[];
  press(key: PickerKey): PickerAnswer;
  previewLimit(max: number): void;
  handoff(): string[];
  returned(texts: (string | undefined)[] | "no editor"): void;
}
