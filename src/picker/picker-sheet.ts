import type { PickerHint, PickerSnapshot } from "./picker.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";
import type { TextCutter } from "./text-cutter.ts";

export type PickerSheet = {
  title: string;
  items: { id: string; label: string }[];
  selected: string;
  empty: string | undefined;
};

const HEADING = "stash";

export function pickerSheetOf(
  snapshot: PickerSnapshot,
  _hints: PickerHint[],
  _columns: number,
  _cutter: TextCutter,
): PickerSheet {
  return {
    title: `${HEADING}${SEPARATOR}${snapshot.scope}`,
    items: snapshot.rows.map((row, index) => ({ id: String(index), label: firstLineOf(row.text) })),
    selected: String(snapshot.rows.findIndex((row) => row.selected)),
    empty: snapshot.empty,
  };
}
