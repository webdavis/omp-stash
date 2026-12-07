import type { PickerSnapshot } from "./picker.ts";
import { firstLineOf } from "../place/row-text.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

type Row = PickerSnapshot["rows"][number];
type Detail = { of: (row: Row) => string; style: string };

const DETAILS: Detail[] = [
  { of: (row) => row.age, style: "warning" },
  { of: (row) => row.place, style: "accent" },
  { of: (row) => row.branch ?? "", style: "success" },
];
const GAP = "  ";

export function draftRowsOf(rows: Row[], _columns: number, _cutter: TextCutter): Span[][] {
  const details = DETAILS.filter(({ of }) => rows.some((row) => of(row) !== ""));
  return rows.map((row) => [
    { t: firstLineOf(row.text) },
    ...details.map(({ of, style }) => ({ t: GAP + of(row), s: style })),
  ]);
}
