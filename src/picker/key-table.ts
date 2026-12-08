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
  const widest = (column: PickerHint[], part: "key" | "does") =>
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

const ALL_KEYS = "all keys";
const ROW_COUNTS = [2, 3, 4, 5];

export function fullKeyTableOf(hints: PickerHint[], width: number, cutter: TextCutter): Span[][] {
  const shown = hints.filter((hint) => hint.does !== ALL_KEYS);
  const allKeys = hints.find((hint) => hint.does === ALL_KEYS);
  const widest = (column: PickerHint[], part: "key" | "does") =>
    Math.max(0, ...column.map((hint) => cutter.widthOf(hint[part])));
  const tables = ROW_COUNTS.map((rows) =>
    Array.from({ length: Math.ceil(shown.length / rows) }, (_, at) => shown.slice(at * rows, (at + 1) * rows)),
  );
  const tableWidth = (columns: PickerHint[][]) =>
    columns.reduce(
      (sum, column, at) =>
        sum + widest(column, "key") + KEY_GAP + widest(column, "does") + (at < columns.length - 1 ? COLUMN_GAP : 0),
      0,
    );
  const columns = tables.find((table) => tableWidth(table) <= width) ?? tables[tables.length - 1];
  const rows = (columns[0] ?? []).map((_, row) =>
    columns.flatMap((column, at) => {
      const hint = column[row];
      if (!hint) return [];
      const last = columns[at + 1]?.[row] === undefined;
      return [
        { t: cutter.pad(hint.key, widest(column, "key") + KEY_GAP), s: "key" },
        { t: last ? hint.does : cutter.pad(hint.does, widest(column, "does") + COLUMN_GAP), s: DOES_STYLE },
      ];
    }),
  );
  return allKeys
    ? [
        ...rows,
        [
          { t: allKeys.key, s: "key" },
          { t: " fewer keys", s: DOES_STYLE },
        ],
      ]
    : rows;
}
