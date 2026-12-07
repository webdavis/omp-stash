import type { PickerSnapshot } from "./picker.ts";
import { SEPARATOR, firstLineOf } from "../place/row-text.ts";

const HEADING = "omp-stash";
const SELECTED_MARKER = "›";
const IDLE_MARKER = " ";

export function pickerLinesOf(snapshot: PickerSnapshot): string[] {
  const filter = [HEADING, snapshot.scope, snapshot.query].join(SEPARATOR);
  const rows = snapshot.rows.map((row) => {
    const marker = row.selected ? SELECTED_MARKER : IDLE_MARKER;
    const context = [row.place, ...(row.branch ? [row.branch] : [])].join(SEPARATOR);
    return `${marker} ${firstLineOf(row.text)}${SEPARATOR}${row.age}${SEPARATOR}${context}`;
  });
  return [filter, ...(snapshot.empty ? [snapshot.empty] : rows)];
}
