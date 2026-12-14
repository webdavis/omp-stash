import type { PickerHint } from "./picker.ts";
import type { Span } from "./span.ts";

const BETWEEN: Span = { t: "     " };

export function keyRowOf(hints: PickerHint[]): Span[] {
  return hints
    .filter((hint) => hint.compact)
    .flatMap((hint, index) => [
      ...(index > 0 ? [BETWEEN] : []),
      { t: hint.key, s: "key" },
      { t: ` ${hint.does}`, s: "muted" },
    ]);
}
