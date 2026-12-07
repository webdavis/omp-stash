import type { PickerHint } from "./picker.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

const KEY_STYLE = "warning";
const DOES_STYLE = "muted";
const KEY_GAP = 2;

export function keyTableOf(hints: PickerHint[], cutter: TextCutter): Span[][] {
  return hints.map((hint) => [
    { t: cutter.pad(hint.key, cutter.widthOf(hint.key) + KEY_GAP), s: KEY_STYLE },
    { t: hint.does, s: DOES_STYLE },
  ]);
}
