import { draftRowsOf } from "./draft-rows.ts";
import { keyTableOf } from "./key-table.ts";
import type { PickerHint, PickerSnapshot } from "./picker.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";
import { searchRowOf } from "./search-row.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export type TerminalSize = { columns: number; rows: number };
export type PickerSheet = {
  title: string;
  items: { id: string; label: string }[];
  selected: string;
  empty: string | undefined;
  term: { head: Span[][]; rows: Record<string, Span[]>; hint: null; notes: (string | Span[])[] };
};

const HEADING = "stash";

export function pickerSheetOf(
  snapshot: PickerSnapshot,
  hints: PickerHint[],
  size: TerminalSize,
  cutter: TextCutter,
): PickerSheet {
  return {
    title: `${HEADING}${SEPARATOR}${snapshot.scope}`,
    items: snapshot.rows.map((row, index) => ({ id: String(index), label: firstLineOf(row.text) })),
    selected: String(snapshot.rows.findIndex((row) => row.selected)),
    empty: snapshot.empty,
    term: {
      head: [searchRowOf(snapshot.query, snapshot.cursor)],
      rows: Object.fromEntries(
        draftRowsOf(snapshot.rows, size.columns, cutter).map((row, index) => [String(index), row]),
      ),
      hint: null,
      notes: ["", ...keyTableOf(hints, cutter)],
    },
  };
}
