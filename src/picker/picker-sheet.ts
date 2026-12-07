import { draftRowsOf } from "./draft-rows.ts";
import { keyTableOf } from "./key-table.ts";
import type { PickerHint, PickerSnapshot } from "./picker.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";
import { searchRowOf } from "./search-row.ts";
import { sheetRoomIn } from "./sheet-room.ts";
import type { Span } from "./span.ts";
import type { TextCutter } from "./text-cutter.ts";

export type TerminalSize = { columns: number; rows: number };
export type PickerSheet = {
  title: string;
  items: { id: string; label: string }[];
  selected: string;
  empty: string | undefined;
  term: {
    head: Span[][];
    rows: Record<string, Span[]>;
    maxRows: number;
    hint: null;
    notes: (string | Span[])[];
  };
};

const HEADING = "stash";
const BLANK_ROW = "";
const SCROLLBAR_CELLS = 1;
const FRAME_CELLS = 4;

export function pickerSheetOf(
  snapshot: PickerSnapshot,
  hints: PickerHint[],
  size: TerminalSize,
  cutter: TextCutter,
): PickerSheet {
  const keys = [BLANK_ROW, ...keyTableOf(hints, cutter)];
  const room = sheetRoomIn(size.rows, keys.length);
  const scrollbar = snapshot.rows.length > room.drafts ? SCROLLBAR_CELLS : 0;
  const drafts = draftRowsOf(snapshot.rows, size.columns - scrollbar, cutter);
  return {
    title: `${HEADING}${SEPARATOR}${snapshot.scope}`,
    items: snapshot.rows.map((row, index) => ({ id: String(index), label: firstLineOf(row.text) })),
    selected: String(snapshot.rows.findIndex((row) => row.selected)),
    empty: snapshot.empty,
    term: {
      head: [searchRowOf(snapshot.query, snapshot.cursor, size.columns - FRAME_CELLS, cutter)],
      rows: Object.fromEntries(drafts.map((row, index) => [String(index), row])),
      maxRows: room.drafts,
      hint: null,
      notes: room.keys ? keys : [],
    },
  };
}
