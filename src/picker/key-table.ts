import type { PickerHint } from "./picker.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

const KEY_STYLE = "warning";
const DOES_STYLE = "muted";
const KEY_GAP = 2;
const COLUMN_GAP = 4;

export function keyTableOf(hints: PickerHint[], cutter: TextCutter): Span[][] {
  const half = Math.ceil(hints.length / 2);
  const columns = [hints.slice(0, half), hints.slice(half)];
  const widest = (column: PickerHint[], part: keyof PickerHint) =>
    Math.max(0, ...column.map((hint) => cutter.widthOf(hint[part])));
  return columns[0].map((_, row) =>
    columns.flatMap((column, at) => {
      const hint = column[row];
      if (!hint) return [];
      const last = columns[at + 1]?.[row] === undefined;
      return [
        { t: cutter.pad(hint.key, widest(column, "key") + KEY_GAP), s: KEY_STYLE },
        { t: last ? hint.does : cutter.pad(hint.does, widest(column, "does") + COLUMN_GAP), s: DOES_STYLE },
      ];
    }),
  );
}
