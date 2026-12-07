import type { PickerHint, PickerSnapshot } from "./picker.ts";
import { SEPARATOR } from "../place/row-text.ts";
import type { TextCutter } from "./text-cutter.ts";

export type PickerSheet = {
  title: string;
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
  };
}
